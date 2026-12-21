import { parse } from "uri-template";
import { BookingsClientContext } from "./bookingsClientContext.js";
import { createRestError } from "../../helpers/error.js";
import type { OperationOptions } from "../../helpers/interfaces.js";
import {
  jsonArrayBookingToApplicationTransform,
  jsonBookingDraftToTransportTransform,
  jsonBookingToApplicationTransform,
} from "../../models/internal/serializers.js";
import { type Booking, BookingDraft } from "../../models/models.js";

export interface CreateOptions extends OperationOptions {}
/**
 * Create a Booking for a free Slot.
 *
 * @param {BookingsClientContext} client
 * @param {BookingDraft} draft
 * @param {CreateOptions} [options]
 */
export async function create(
  client: BookingsClientContext,
  draft: BookingDraft,
  options?: CreateOptions,
): Promise<Booking> {
  const path = parse("/api/bookings").expand({});
  const httpRequestOptions = {
    headers: {},body: jsonBookingDraftToTransportTransform(draft),
  };
  const response = await client.pathUnchecked(path).post(httpRequestOptions);


  if (typeof options?.operationOptions?.onResponse === "function") {
    options?.operationOptions?.onResponse(response);
  }
  if (+response.status === 201 && response.headers["content-type"]?.split(";")[0].trim().toLowerCase() === "application/json") {
    return jsonBookingToApplicationTransform(response.body)!;
  }
  throw createRestError(response);
}
;
export interface ListOptions extends OperationOptions {}
/**
 * List Bookings whose start is after the current instant, ordered by startsAt
 * then id ascending.
 *
 * @param {BookingsClientContext} client
 * @param {ListOptions} [options]
 */
export async function list(
  client: BookingsClientContext,
  options?: ListOptions,
): Promise<Array<Booking>> {
  const path = parse("/api/bookings").expand({});
  const httpRequestOptions = {
    headers: {},
  };
  const response = await client.pathUnchecked(path).get(httpRequestOptions);


  if (typeof options?.operationOptions?.onResponse === "function") {
    options?.operationOptions?.onResponse(response);
  }
  if (+response.status === 200 && response.headers["content-type"]?.split(";")[0].trim().toLowerCase() === "application/json") {
    return jsonArrayBookingToApplicationTransform(response.body)!;
  }
  throw createRestError(response);
}
;
