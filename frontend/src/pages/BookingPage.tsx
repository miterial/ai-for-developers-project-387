import {
  Alert,
  Anchor,
  Badge,
  Button,
  Card,
  Container,
  Group,
  Loader,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { Link } from 'react-router';

import { fetchMeetingTypes, type MeetingType } from '../api/meetingTypes';
import { useLoadState } from '../lib/useLoadState';

export default function BookingPage() {
  const { state, reload } = useLoadState<MeetingType[]>(fetchMeetingTypes);

  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        <Stack gap="sm" align="flex-start">
          <Title order={1}>Book a meeting</Title>
          <Anchor component={Link} to="/">
            Back to home
          </Anchor>
        </Stack>

        {state.status === 'loading' && (
          <Stack align="center" role="status" aria-label="Loading meeting types" gap="sm">
            <Loader />
            <Text c="dimmed">Loading meeting types</Text>
          </Stack>
        )}

        {state.status === 'error' && (
          <Alert color="red" title="Could not load meeting types">
            <Stack gap="sm" align="flex-start">
              <Text>Something went wrong while loading meeting types.</Text>
              <Button variant="light" color="red" onClick={reload}>
                Retry
              </Button>
            </Stack>
          </Alert>
        )}

        {state.status === 'success' && state.data.length === 0 && (
          <Text>No meeting types yet</Text>
        )}

        {state.status === 'success' && state.data.length > 0 && (
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            {state.data.map((meetingType) => (
              <Card
                key={meetingType.id}
                component={Link}
                to={`/booking/${meetingType.id}`}
                withBorder
                padding="lg"
                radius="md"
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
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
          </SimpleGrid>
        )}
      </Stack>
    </Container>
  );
}
