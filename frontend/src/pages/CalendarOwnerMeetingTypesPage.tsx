import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  NumberInput,
  Skeleton,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { useState } from 'react';

import {
  createMeetingType,
  fetchMeetingTypes,
  ValidationError,
  type MeetingType,
} from '../api/meetingTypes';
import CalendarOwnerLayout from '../components/CalendarOwnerLayout';
import { useLoadState } from '../lib/useLoadState';

type FieldName = 'name' | 'description' | 'durationMinutes';
type FieldErrors = Partial<Record<FieldName, string>>;

const INTEGER_PATTERN = /^-?\d+$/;

const PRESET_DURATIONS = [
  { minutes: 15, label: '15 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 hour' },
] as const;

function validateForm(name: string, description: string, duration: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    errors.name = 'Name is required';
  } else if (trimmedName.length > 200) {
    errors.name = 'Name must be at most 200 characters';
  }

  const trimmedDescription = description.trim();
  if (trimmedDescription.length > 2000) {
    errors.description = 'Description must be at most 2000 characters';
  }

  const trimmedDuration = duration.trim();
  if (trimmedDuration.length === 0) {
    errors.durationMinutes = 'Duration is required';
  } else if (!INTEGER_PATTERN.test(trimmedDuration)) {
    errors.durationMinutes = 'Duration must be a whole number';
  } else {
    const durationMinutes = Number(trimmedDuration);
    if (durationMinutes < 1 || durationMinutes > 540) {
      errors.durationMinutes = 'Duration must be between 1 and 540 minutes';
    }
  }

  return errors;
}

export default function CalendarOwnerMeetingTypesPage() {
  const { state: listState, reload: reloadList } = useLoadState<MeetingType[]>(fetchMeetingTypes);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState<string>('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    const nextErrors = validateForm(name, description, duration);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    setSubmitError(false);
    setSuccessMessage(null);
    try {
      await createMeetingType({
        name: name.trim(),
        description: description.trim().length > 0 ? description.trim() : null,
        durationMinutes: Number(duration.trim()),
      });
      setName('');
      setDescription('');
      setDuration('');
      setSuccessMessage('Meeting type created');
      reloadList();
    } catch (error) {
      if (error instanceof ValidationError) {
        const serverErrors: FieldErrors = {};
        if (error.fields.name !== undefined) {
          serverErrors.name = error.fields.name;
        }
        if (error.fields.description !== undefined) {
          serverErrors.description = error.fields.description;
        }
        if (error.fields.durationMinutes !== undefined) {
          serverErrors.durationMinutes = error.fields.durationMinutes;
        }
        if (Object.keys(serverErrors).length > 0) {
          setErrors(serverErrors);
        } else {
          setSubmitError(true);
        }
      } else {
        setSubmitError(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CalendarOwnerLayout active="meeting-types">
      <Stack
        component="section"
        aria-labelledby="create-meeting-type-heading"
        gap="md"
      >
        <Title order={2} size="h3" id="create-meeting-type-heading">
          Create meeting type
        </Title>
        <Card
          withBorder
          padding="lg"
          radius="md"
          component="form"
          onSubmit={(event) => {
            event.preventDefault();
            handleSubmit();
          }}
        >
          <Stack gap="md">
            <TextInput
              label="Name"
              value={name}
              error={errors.name}
              onChange={(event) => {
                setName(event.currentTarget.value);
                setErrors((current) => ({ ...current, name: undefined }));
              }}
            />
            <Textarea
              label="Description"
              description="Optional"
              value={description}
              error={errors.description}
              onChange={(event) => {
                setDescription(event.currentTarget.value);
                setErrors((current) => ({ ...current, description: undefined }));
              }}
            />
            <NumberInput
              label="Duration in minutes"
              description="Must fit the 09:00–18:00 working day"
              value={duration}
              error={errors.durationMinutes}
              onChange={(value) => {
                setDuration(String(value));
                setErrors((current) => ({ ...current, durationMinutes: undefined }));
              }}
            />
            <Group gap="xs" role="group" aria-label="Preset durations">
              {PRESET_DURATIONS.map((preset) => (
                <Button
                  key={preset.minutes}
                  type="button"
                  variant="light"
                  size="xs"
                  onClick={() => {
                    setDuration(String(preset.minutes));
                    setErrors((current) => ({ ...current, durationMinutes: undefined }));
                  }}
                >
                  {preset.label}
                </Button>
              ))}
            </Group>
            <Group justify="flex-end">
              <Button
                type="button"
                size="sm"
                loading={submitting}
                disabled={submitting}
                onClick={() => void handleSubmit()}
              >
                Create meeting type
              </Button>
            </Group>
          </Stack>
        </Card>

        {successMessage !== null && (
          <Alert color="green" role="status">
            <Text>{successMessage}</Text>
          </Alert>
        )}

        {submitError && (
          <Alert color="red" title="Could not create meeting type">
            <Stack gap="sm" align="flex-start">
              <Text>Something went wrong while creating the meeting type.</Text>
              <Button
                variant="light"
                color="red"
                loading={submitting}
                disabled={submitting}
                onClick={() => void handleSubmit()}
              >
                Retry
              </Button>
            </Stack>
          </Alert>
        )}
      </Stack>

      <Stack component="section" aria-labelledby="meeting-types-heading" gap="md">
        <Title order={2} size="h3" id="meeting-types-heading">
          Meeting types
        </Title>

        {listState.status === 'loading' && (
          <Stack role="status" aria-label="Loading meeting types" gap="md">
            <Skeleton height={96} radius="md" />
            <Skeleton height={96} radius="md" />
          </Stack>
        )}

        {listState.status === 'error' && (
          <Alert color="red" title="Could not load meeting types">
            <Stack gap="sm" align="flex-start">
              <Text>Something went wrong while loading meeting types.</Text>
              <Button variant="light" color="red" onClick={reloadList}>
                Retry
              </Button>
            </Stack>
          </Alert>
        )}

        {listState.status === 'success' && listState.data.length === 0 && (
          <Text>No meeting types yet</Text>
        )}

        {listState.status === 'success' && listState.data.length > 0 && (
          <Stack gap="md">
            {listState.data.map((meetingType) => (
              <Card key={meetingType.id} withBorder padding="lg" radius="md">
                <Stack gap="xs">
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Text fw={600} size="lg">
                      {meetingType.name}
                    </Text>
                    <Badge variant="light">{meetingType.durationMinutes} min</Badge>
                  </Group>
                  {meetingType.description !== null && (
                    <Text size="sm" c="dimmed">
                      {meetingType.description}
                    </Text>
                  )}
                </Stack>
              </Card>
            ))}
          </Stack>
        )}
      </Stack>
    </CalendarOwnerLayout>
  );
}
