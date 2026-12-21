import { Button, Card, Container, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

const steps = [
  {
    title: 'Pick a meeting type',
    description: 'The calendar owner sets its name, description, and duration.',
  },
  {
    title: 'Pick a free slot',
    description: 'The calendar shows only the slots that are still free.',
  },
  {
    title: 'Book the slot',
    description: 'The booking keeps the slot yours.',
  },
];

export default function HomePage() {
  return (
    <Container size="md" py="xl">
      <Stack gap="xl">
        <Stack gap="sm" align="flex-start">
          <Title order={1}>MeetMe</Title>
          <Text c="dimmed">
            A call calendar: pick a meeting type and book a free slot — no sign-up
            required.
          </Text>
          <Button component={Link} to="/booking">
            Book a meeting
          </Button>
        </Stack>

        <Stack gap="md">
          <Title order={2}>How it works</Title>
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            {steps.map((step, index) => (
              <Card key={step.title} withBorder padding="lg" radius="md">
                <Stack gap="xs">
                  <Text fw={700} c="dimmed">
                    {index + 1}
                  </Text>
                  <Text fw={600}>{step.title}</Text>
                  <Text size="sm" c="dimmed">
                    {step.description}
                  </Text>
                </Stack>
              </Card>
            ))}
          </SimpleGrid>
        </Stack>
      </Stack>
    </Container>
  );
}
