import {
  Alert,
  Anchor,
  Button,
  Container,
  Loader,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';

import {
  BookingValidationError,
  createBooking,
  fetchMeetingType,
  fetchSlots,
  MeetingTypeNotFoundError,
  SlotUnavailableError,
  type Booking,
  type MeetingType,
  type Slot,
  type SlotCalendar as SlotCalendarData,
} from '../api/meetingTypes';
import SlotCalendar from '../components/SlotCalendar';
import {
  formatInstantFullDate,
  formatInstantTimeRange,
  getViewerTimeZone,
} from '../lib/dateTime';

type DetailState =
  | { status: 'loading' }
  | { status: 'success'; meetingType: MeetingType; slotCalendar: SlotCalendarData }
  | { status: 'not-found' }
  | { status: 'error' };

const NUMERIC_ID = /^\d+$/;

export default function BookingDetailPage() {
  const { meetingTypeId } = useParams<{ meetingTypeId: string }>();
  const id = meetingTypeId ?? '';
  const numericId = NUMERIC_ID.test(id);
  const [state, setState] = useState<DetailState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [selectionSequence, setSelectionSequence] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [guestName, setGuestName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [slotErrors, setSlotErrors] = useState<string[]>([]);
  const [conflictDetail, setConflictDetail] = useState<string | null>(null);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [closePopupToken, setClosePopupToken] = useState(0);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const viewerTimeZone = getViewerTimeZone();

  useEffect(() => {
    if (selectedSlot === null) {
      return;
    }
    const input = nameInputRef.current;
    if (input === null) {
      return;
    }
    const prefersReducedMotion =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    input.scrollIntoView?.({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'center',
    });
    input.focus({ preventScroll: true });
  }, [selectedSlot, selectionSequence]);

  useEffect(() => {
    if (!numericId) {
      setState({ status: 'not-found' });
      return undefined;
    }
    let active = true;
    setState({ status: 'loading' });
    setSelectedSlot(null);
    setSelectedDate(null);
    setGuestName('');
    setNameError(null);
    setSlotErrors([]);
    setConflictDetail(null);
    setSubmitFailed(false);
    setSubmitting(false);
    setConfirmedBooking(null);
    Promise.all([fetchMeetingType(id), fetchSlots(id)])
      .then(([meetingType, slotCalendar]) => {
        if (active) {
          setState({ status: 'success', meetingType, slotCalendar });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        if (error instanceof MeetingTypeNotFoundError) {
          setState({ status: 'not-found' });
        } else {
          setState({ status: 'error' });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt, id, numericId]);

  const clearSubmissionErrors = () => {
    setNameError(null);
    setSlotErrors([]);
    setConflictDetail(null);
    setSubmitFailed(false);
  };

  const handleDayOpen = (date: string) => {
    if (selectedDate !== null && selectedDate !== date) {
      setSelectedSlot(null);
      setSelectedDate(null);
      clearSubmissionErrors();
    }
  };

  const handleSelectSlot = (slot: Slot, date: string) => {
    setSelectedSlot(slot);
    setSelectionSequence((value) => value + 1);
    setSelectedDate(date);
    clearSubmissionErrors();
  };

  const submitBooking = async () => {
    if (state.status !== 'success' || selectedSlot === null || submitting) {
      return;
    }
    const trimmedName = guestName.trim();
    if (trimmedName.length === 0) {
      setNameError('Name is required');
      setSlotErrors([]);
      setSubmitFailed(false);
      return;
    }
    if (trimmedName.length > 200) {
      setNameError('Name must be at most 200 characters');
      setSlotErrors([]);
      setSubmitFailed(false);
      return;
    }

    clearSubmissionErrors();
    setSubmitting(true);
    try {
      const created = await createBooking({
        meetingTypeId: state.meetingType.id,
        guestName: trimmedName,
        startsAt: selectedSlot.startsAt,
      });
      setConfirmedBooking(created);
    } catch (error) {
      if (error instanceof SlotUnavailableError) {
        setSelectedSlot(null);
        setSelectedDate(null);
        setClosePopupToken((value) => value + 1);
        setConflictDetail(error.detail);
        await fetchSlots(id)
          .then((slotCalendar) => {
            setState((previous) =>
              previous.status === 'success'
                ? { ...previous, slotCalendar }
                : previous,
            );
          })
          .catch(() => undefined);
      } else if (error instanceof BookingValidationError) {
        const guestNameError = error.fields.guestName ?? null;
        const otherErrors = Object.entries(error.fields)
          .filter(([field]) => field !== 'guestName')
          .map(([, message]) => message);
        setNameError(guestNameError);
        if (guestNameError === null && otherErrors.length === 0) {
          setSlotErrors([error.detail]);
        } else {
          setSlotErrors(otherErrors);
        }
      } else {
        setSubmitFailed(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitBooking();
  };

  return (
    <Container size="md" py="xl">
      {state.status === 'loading' && (
        <Stack align="center" role="status" aria-label="Loading meeting type and availability" gap="sm">
          <Loader />
          <Text c="dimmed">Loading meeting type and availability</Text>
        </Stack>
      )}

      {state.status === 'not-found' && (
        <Stack gap="md" align="flex-start">
          <Title order={1}>Meeting type not found</Title>
          <Anchor component={Link} to="/booking">
            Back to meeting types
          </Anchor>
        </Stack>
      )}

      {state.status === 'error' && (
        <Stack gap="md" align="flex-start">
          <Anchor component={Link} to="/booking">
            Back to meeting types
          </Anchor>
          <Alert color="red" title="Could not load meeting type">
            <Stack gap="sm" align="flex-start">
              <Text>Something went wrong while loading this meeting type.</Text>
              <Button variant="light" color="red" onClick={() => setAttempt((value) => value + 1)}>
                Retry
              </Button>
            </Stack>
          </Alert>
        </Stack>
      )}

      {state.status === 'success' && confirmedBooking !== null && (
        <Stack gap="lg" w="100%">
          <Title order={1}>You're booked!</Title>
          <Stack gap="xs">
            <Text fw={600} size="lg">
              {state.meetingType.name}
            </Text>
            <Text>{formatInstantFullDate(confirmedBooking.startsAt, viewerTimeZone)}</Text>
            <Text>
              {formatInstantTimeRange(
                confirmedBooking.startsAt,
                confirmedBooking.endsAt,
                viewerTimeZone,
              )}
            </Text>
            <Text size="sm" c="dimmed">
              Times shown in your time zone: {viewerTimeZone}
            </Text>
          </Stack>
          <Stack gap={4}>
            <Text size="sm" c="dimmed">
              Guest
            </Text>
            <Text>{confirmedBooking.guestName}</Text>
          </Stack>
          <Stack gap="xs" align="flex-start">
            <Anchor component={Link} to="/booking">
              Book another meeting
            </Anchor>
            <Anchor component={Link} to="/">
              Back to home
            </Anchor>
          </Stack>
        </Stack>
      )}

      {state.status === 'success' && confirmedBooking === null && (
        <Stack gap="lg" w="100%">
          <Anchor component={Link} to="/booking">
            Back to meeting types
          </Anchor>
          <Stack gap="xs">
            <Title order={1}>{state.meetingType.name}</Title>
            <Text size="sm" fw={600}>
              {state.meetingType.durationMinutes} min
            </Text>
            {state.meetingType.description !== null && (
              <Text c="dimmed">{state.meetingType.description}</Text>
            )}
          </Stack>
          <Text size="sm" c="dimmed">
            Times shown in your time zone: {viewerTimeZone}
          </Text>
          {state.slotCalendar.days.some((day) => day.slots.length > 0) ? (
            <SlotCalendar
              days={state.slotCalendar.days}
              viewerTimeZone={viewerTimeZone}
              selectedSlotStartsAt={selectedSlot?.startsAt ?? null}
              closePopupToken={closePopupToken}
              onSelectSlot={handleSelectSlot}
              onDayOpen={handleDayOpen}
            />
          ) : (
            <Text>No free slots in the next 14 days</Text>
          )}
          {conflictDetail !== null && (
            <Alert color="red" title="Slot unavailable">
              <Text>{conflictDetail}</Text>
            </Alert>
          )}
          {slotErrors.length > 0 && (
            <Stack gap={4} role="alert">
              {slotErrors.map((message) => (
                <Text key={message} c="red" size="sm">
                  {message}
                </Text>
              ))}
            </Stack>
          )}
          {submitFailed && (
            <Alert color="red" title="Could not confirm booking">
              <Stack gap="sm" align="flex-start">
                <Text>Something went wrong while confirming your booking.</Text>
                <Button
                  type="button"
                  variant="light"
                  color="red"
                  onClick={() => void submitBooking()}
                  disabled={submitting}
                >
                  Retry
                </Button>
              </Stack>
            </Alert>
          )}
          {selectedSlot !== null && (
            <form onSubmit={handleSubmit} noValidate style={{ width: '100%' }}>
              <Stack gap="md" w="100%">
                <TextInput
                  ref={nameInputRef}
                  label="Your name"
                  name="guestName"
                  value={guestName}
                  onChange={(event) => {
                    setGuestName(event.currentTarget.value);
                    if (nameError !== null) {
                      setNameError(null);
                    }
                  }}
                  error={nameError}
                  w="100%"
                />
                <Button
                  type="submit"
                  loading={submitting}
                  disabled={submitting}
                  aria-busy={submitting}
                  fullWidth
                >
                  Confirm booking
                </Button>
              </Stack>
            </form>
          )}
        </Stack>
      )}
    </Container>
  );
}
