import {
  create as createBookingOperation,
  list as listBookingsOperation,
} from './generated/src/api/bookingsClient/bookingsClientOperations.js';
import {
  create as createMeetingTypeOperation,
  get as getMeetingTypeOperation,
  list as listMeetingTypesOperation,
  slots as getSlotsOperation,
} from './generated/src/api/meetingTypesClient/meetingTypesClientOperations.js';
import type {
  Booking,
  BookingDraft,
  MeetingType,
  MeetingTypeDraft,
  SlotCalendar,
} from './generated/src/index.js';
import { apiClientContext } from './httpTransport';

export type {
  Booking,
  BookingDraft,
  MeetingType,
  MeetingTypeDraft,
  Slot,
  SlotCalendar,
  SlotDay,
} from './generated/src/index.js';

interface ProblemDetails {
  code?: string;
  detail?: string;
  errors?: Record<string, string>;
}

interface GeneratedRestError extends Error {
  status?: unknown;
  body?: unknown;
}

interface RestErrorInfo {
  status: number;
  problem: ProblemDetails | null;
}

export class MeetingTypeNotFoundError extends Error {
  constructor() {
    super('Meeting type not found');
    this.name = 'MeetingTypeNotFoundError';
  }
}

export class ValidationError extends Error {
  readonly fields: Record<string, string>;

  constructor(fields: Record<string, string>) {
    super('Validation failed');
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

export class ApiRequestError extends Error {
  readonly status: number | undefined;
  readonly detail: string | undefined;

  constructor(message = 'Request failed', status?: number, detail?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.detail = detail;
  }
}

export class BookingValidationError extends Error {
  readonly fields: Record<string, string>;
  readonly detail: string;

  constructor(fields: Record<string, string>, detail = 'Request validation failed') {
    super(detail);
    this.name = 'BookingValidationError';
    this.fields = fields;
    this.detail = detail;
  }
}

export class SlotUnavailableError extends Error {
  readonly detail: string;

  constructor(detail = 'This slot has just been booked. Please choose another free slot.') {
    super(detail);
    this.name = 'SlotUnavailableError';
    this.detail = detail;
  }
}

function readProblemBody(error: GeneratedRestError): ProblemDetails | null {
  if (typeof error.body !== 'object' || error.body === null) {
    return null;
  }
  return error.body as ProblemDetails;
}

function readGeneratedRestError(error: unknown): RestErrorInfo | null {
  if (!(error instanceof Error) || error.name !== 'RestError') {
    return null;
  }
  const restError = error as GeneratedRestError;
  const rawStatus =
    typeof restError.status === 'string' || typeof restError.status === 'number'
      ? Number(restError.status)
      : Number.NaN;
  if (Number.isNaN(rawStatus)) {
    return null;
  }
  return { status: rawStatus, problem: readProblemBody(restError) };
}

function isProblem(restError: RestErrorInfo, status: number, code: string): boolean {
  return restError.status === status && restError.problem?.code === code;
}

function validationProblem(restError: RestErrorInfo): ProblemDetails | null {
  return isProblem(restError, 400, 'validation_failed') ? restError.problem : null;
}

function mapMeetingTypeError(error: unknown): unknown {
  const restError = readGeneratedRestError(error);
  if (restError === null) {
    return error;
  }
  if (isProblem(restError, 404, 'meeting_type_not_found')) {
    return new MeetingTypeNotFoundError();
  }
  return new ApiRequestError();
}

export async function fetchMeetingTypes(): Promise<MeetingType[]> {
  try {
    return await listMeetingTypesOperation(apiClientContext);
  } catch (error) {
    if (readGeneratedRestError(error) !== null) {
      throw new ApiRequestError();
    }
    throw error;
  }
}

export async function createMeetingType(draft: MeetingTypeDraft): Promise<MeetingType> {
  try {
    return await createMeetingTypeOperation(apiClientContext, draft);
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError === null) {
      throw error;
    }
    const problem = validationProblem(restError);
    if (problem?.errors !== undefined) {
      throw new ValidationError(problem.errors);
    }
    throw new ApiRequestError(restError.problem?.detail ?? 'Request failed');
  }
}

export async function fetchMeetingType(id: string): Promise<MeetingType> {
  try {
    return await getMeetingTypeOperation(apiClientContext, Number(id));
  } catch (error) {
    throw mapMeetingTypeError(error);
  }
}

export async function fetchSlots(id: string): Promise<SlotCalendar> {
  try {
    return await getSlotsOperation(apiClientContext, Number(id));
  } catch (error) {
    throw mapMeetingTypeError(error);
  }
}

export async function createBooking(input: BookingDraft): Promise<Booking> {
  try {
    return await createBookingOperation(apiClientContext, input);
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError === null) {
      throw error;
    }
    const problem = validationProblem(restError);
    if (problem !== null) {
      throw new BookingValidationError(
        problem.errors ?? {},
        problem.detail ?? 'Request validation failed',
      );
    }
    if (isProblem(restError, 409, 'slot_unavailable')) {
      throw new SlotUnavailableError(restError.problem?.detail);
    }
    throw new ApiRequestError(
      restError.problem?.detail ?? 'Request failed',
      restError.status,
      restError.problem?.detail,
    );
  }
}

export async function fetchBookings(): Promise<Booking[]> {
  try {
    return await listBookingsOperation(apiClientContext);
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError === null) {
      throw error;
    }
    const detail = restError.problem?.detail;
    throw new ApiRequestError(detail ?? 'Request failed', restError.status, detail);
  }
}
