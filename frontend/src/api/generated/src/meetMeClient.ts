import {
  type BookingsClientContext,
  type BookingsClientOptions,
  createBookingsClientContext,
} from "./api/bookingsClient/bookingsClientContext.js";
import {
  create as create_2,
  CreateOptions as CreateOptions_2,
  list as list_2,
  ListOptions as ListOptions_2,
} from "./api/bookingsClient/bookingsClientOperations.js";
import {
  createMeetingTypesClientContext,
  type MeetingTypesClientContext,
  type MeetingTypesClientOptions,
} from "./api/meetingTypesClient/meetingTypesClientContext.js";
import {
  create,
  CreateOptions,
  get,
  GetOptions,
  list,
  ListOptions,
  slots,
  SlotsOptions,
} from "./api/meetingTypesClient/meetingTypesClientOperations.js";
import type { MeetMeClientOptions } from "./api/meetMeClientContext.js";
import { BookingDraft, MeetingTypeDraft } from "./models/models.js";

export class MeetMeClient {
  meetingTypesClient: MeetingTypesClient;
  bookingsClient: BookingsClient
  constructor(options?: MeetMeClientOptions) {
    this.meetingTypesClient = new MeetingTypesClient(options);;this
      .bookingsClient = new BookingsClient(options);
  }
}
export class BookingsClient {
  #context: BookingsClientContext
  constructor(options?: BookingsClientOptions) {
    this.#context = createBookingsClientContext(options);

  }
  /**
   * Create a Booking for a free Slot.
   *
   * @param {BookingDraft} draft
   * @param {CreateOptions_2} [options]
   */
  async create(draft: BookingDraft, options?: CreateOptions_2) {
    return create_2(this.#context, draft, options);
  };
  /**
   * List Bookings whose start is after the current instant, ordered by startsAt
   * then id ascending.
   *
   * @param {ListOptions_2} [options]
   */
  async list(options?: ListOptions_2) {
    return list_2(this.#context, options);
  }
}
export class MeetingTypesClient {
  #context: MeetingTypesClientContext
  constructor(options?: MeetingTypesClientOptions) {
    this.#context = createMeetingTypesClientContext(options);

  }
  /**
   * List all Meeting types ordered by id ascending.
   *
   * @param {ListOptions} [options]
   */
  async list(options?: ListOptions) {
    return list(this.#context, options);
  };
  /**
   * Create a Meeting type.
   *
   * @param {MeetingTypeDraft} draft
   * @param {CreateOptions} [options]
   */
  async create(draft: MeetingTypeDraft, options?: CreateOptions) {
    return create(this.#context, draft, options);
  };
  /**
   * Get one Meeting type by id.
   *
   * @param {number} id
   * @param {GetOptions} [options]
   */
  async get(id: number, options?: GetOptions) {
    return get(this.#context, id, options);
  };
  /**
   * Get free Slots for a Meeting type over the next 14 Berlin-local calendar
   * days.
   *
   * @param {number} id
   * @param {SlotsOptions} [options]
   */
  async slots(id: number, options?: SlotsOptions) {
    return slots(this.#context, id, options);
  }
}
