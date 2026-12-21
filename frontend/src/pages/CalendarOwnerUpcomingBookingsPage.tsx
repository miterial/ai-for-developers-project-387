import {
  Alert,
  Button,
  Card,
  Group,
  Skeleton,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';

import { fetchBookings, type Booking } from '../api/meetingTypes';
import CalendarOwnerLayout from '../components/CalendarOwnerLayout';
import { formatInstantDateWithYear, formatInstantTimeRange } from '../lib/dateTime';
import { useLoadState } from '../lib/useLoadState';

const BERLIN_TIME_ZONE = 'Europe/Berlin';

function BookingCard({ booking }: { booking: Booking }) {
  const fields = [
    { label: 'Meeting type', value: booking.meetingTypeName },
    { label: 'Guest', value: booking.guestName },
    { label: 'Date', value: formatInstantDateWithYear(booking.startsAt, BERLIN_TIME_ZONE) },
    {
      label: 'Time',
      value: formatInstantTimeRange(booking.startsAt, booking.endsAt, BERLIN_TIME_ZONE),
    },
  ];
  return (
    <Card withBorder padding="md" radius="md">
      <Stack gap="sm">
        {fields.map((field) => (
          <Stack key={field.label} gap={0}>
            <Text size="xs" c="dimmed" fw={600}>
              {field.label}
            </Text>
            <Text>{field.value}</Text>
          </Stack>
        ))}
      </Stack>
    </Card>
  );
}

export default function CalendarOwnerUpcomingBookingsPage() {
  const { state, reload } = useLoadState<Booking[]>(fetchBookings);
  const isNarrow = useMediaQuery('(max-width: 48em)');

  return (
    <CalendarOwnerLayout active="upcoming-bookings">
      <Stack gap="md" w="100%">
        <Group justify="space-between" align="center" wrap="wrap">
          <Title order={2} size="h3">
            Upcoming bookings
          </Title>
          <Button variant="light" onClick={reload}>
            Refresh
          </Button>
        </Group>

        {state.status === 'loading' && (
          <Stack role="status" aria-label="Loading upcoming bookings" gap="md">
            <Skeleton height={40} radius="sm" />
            <Skeleton height={40} radius="sm" />
            <Skeleton height={40} radius="sm" />
          </Stack>
        )}

        {state.status === 'error' && (
          <Alert color="red" title="Could not load upcoming bookings">
            <Stack gap="sm" align="flex-start">
              <Text>Something went wrong while loading upcoming bookings.</Text>
              <Button variant="light" color="red" onClick={reload}>
                Retry
              </Button>
            </Stack>
          </Alert>
        )}

        {state.status === 'success' && (
          <Stack gap="md" w="100%">
            <Text size="sm" c="dimmed">
              Times shown in Europe/Berlin
            </Text>

            {state.data.length === 0 ? (
              <Text>No upcoming bookings</Text>
            ) : isNarrow ? (
              <Stack gap="md" w="100%">
                {state.data.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} />
                ))}
              </Stack>
            ) : (
              <Table.ScrollContainer minWidth={480}>
                <Table>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>Meeting type</Table.Th>
                      <Table.Th>Guest</Table.Th>
                      <Table.Th>Date</Table.Th>
                      <Table.Th>Time</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {state.data.map((booking) => (
                      <Table.Tr key={booking.id}>
                        <Table.Td>{booking.meetingTypeName}</Table.Td>
                        <Table.Td>{booking.guestName}</Table.Td>
                        <Table.Td>
                          {formatInstantDateWithYear(booking.startsAt, BERLIN_TIME_ZONE)}
                        </Table.Td>
                        <Table.Td>
                          {formatInstantTimeRange(
                            booking.startsAt,
                            booking.endsAt,
                            BERLIN_TIME_ZONE,
                          )}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Stack>
        )}
      </Stack>
    </CalendarOwnerLayout>
  );
}
