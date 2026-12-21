import { parse } from "uri-template";
import { MeetingTypesClientContext } from "./meetingTypesClientContext.js";
import { createRestError } from "../../helpers/error.js";
import type { OperationOptions } from "../../helpers/interfaces.js";
import {
  jsonArrayMeetingTypeToApplicationTransform,
  jsonMeetingTypeDraftToTransportTransform,
  jsonMeetingTypeToApplicationTransform,
  jsonSlotCalendarToApplicationTransform,
} from "../../models/internal/serializers.js";
import {
  type MeetingType,
  MeetingTypeDraft,
  type SlotCalendar,
} from "../../models/models.js";

export interface ListOptions extends OperationOptions {}
/**
 * List all Meeting types ordered by id ascending.
 *
 * @param {MeetingTypesClientContext} client
 * @param {ListOptions} [options]
 */
export async function list(
  client: MeetingTypesClientContext,
  options?: ListOptions,
): Promise<Array<MeetingType>> {
  const path = parse("/api/meeting-types").expand({});
  const httpRequestOptions = {
    headers: {},
  };
  const response = await client.pathUnchecked(path).get(httpRequestOptions);


  if (typeof options?.operationOptions?.onResponse === "function") {
    options?.operationOptions?.onResponse(response);
  }
  if (+response.status === 200 && response.headers["content-type"]?.split(";")[0].trim().toLowerCase() === "application/json") {
    return jsonArrayMeetingTypeToApplicationTransform(response.body)!;
  }
  throw createRestError(response);
}
;
export interface CreateOptions extends OperationOptions {}
/**
 * Create a Meeting type.
 *
 * @param {MeetingTypesClientContext} client
 * @param {MeetingTypeDraft} draft
 * @param {CreateOptions} [options]
 */
export async function create(
  client: MeetingTypesClientContext,
  draft: MeetingTypeDraft,
  options?: CreateOptions,
): Promise<MeetingType> {
  const path = parse("/api/meeting-types").expand({});
  const httpRequestOptions = {
    headers: {},body: jsonMeetingTypeDraftToTransportTransform(draft),
  };
  const response = await client.pathUnchecked(path).post(httpRequestOptions);


  if (typeof options?.operationOptions?.onResponse === "function") {
    options?.operationOptions?.onResponse(response);
  }
  if (+response.status === 201 && response.headers["content-type"]?.split(";")[0].trim().toLowerCase() === "application/json") {
    return jsonMeetingTypeToApplicationTransform(response.body)!;
  }
  throw createRestError(response);
}
;
export interface GetOptions extends OperationOptions {}
/**
 * Get one Meeting type by id.
 *
 * @param {MeetingTypesClientContext} client
 * @param {number} id
 * @param {GetOptions} [options]
 */
export async function get(
  client: MeetingTypesClientContext,
  id: number,
  options?: GetOptions,
): Promise<MeetingType> {
  const path = parse("/api/meeting-types/{id}").expand({
    id: id
  });
  const httpRequestOptions = {
    headers: {},
  };
  const response = await client.pathUnchecked(path).get(httpRequestOptions);


  if (typeof options?.operationOptions?.onResponse === "function") {
    options?.operationOptions?.onResponse(response);
  }
  if (+response.status === 200 && response.headers["content-type"]?.split(";")[0].trim().toLowerCase() === "application/json") {
    return jsonMeetingTypeToApplicationTransform(response.body)!;
  }
  throw createRestError(response);
}
;
export interface SlotsOptions extends OperationOptions {}
/**
 * Get free Slots for a Meeting type over the next 14 Berlin-local calendar
 * days.
 *
 * @param {MeetingTypesClientContext} client
 * @param {number} id
 * @param {SlotsOptions} [options]
 */
export async function slots(
  client: MeetingTypesClientContext,
  id: number,
  options?: SlotsOptions,
): Promise<SlotCalendar> {
  const path = parse("/api/meeting-types/{id}/slots").expand({
    id: id
  });
  const httpRequestOptions = {
    headers: {},
  };
  const response = await client.pathUnchecked(path).get(httpRequestOptions);


  if (typeof options?.operationOptions?.onResponse === "function") {
    options?.operationOptions?.onResponse(response);
  }
  if (+response.status === 200 && response.headers["content-type"]?.split(";")[0].trim().toLowerCase() === "application/json") {
    return jsonSlotCalendarToApplicationTransform(response.body)!;
  }
  throw createRestError(response);
}
;
