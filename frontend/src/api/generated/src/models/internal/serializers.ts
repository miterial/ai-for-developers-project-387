import type {
  Booking,
  BookingDraft,
  MeetingType,
  MeetingTypeDraft,
  Slot,
  SlotCalendar,
  SlotDay,
} from "../models.js";

export function decodeBase64(value: string): Uint8Array | undefined {
  if(!value) {
    return value as any;
  }
  // Normalize Base64URL to Base64
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
    .padEnd(value.length + (4 - (value.length % 4)) % 4, '=');

  return new Uint8Array(Buffer.from(base64, 'base64'));
}export function encodeUint8Array(
  value: Uint8Array | undefined | null,
  encoding: BufferEncoding,
): string | undefined {
  if (!value) {
    return value as any;
  }
  return Buffer.from(value).toString(encoding);
}export function dateDeserializer(date?: string | null): Date {
  if (!date) {
    return date as any;
  }

  return new Date(date);
}export function dateRfc7231Deserializer(date?: string | null): Date {
  if (!date) {
    return date as any;
  }

  return new Date(date);
}export function dateRfc3339Serializer(date?: Date | null): string {
  if (!date) {
    return date as any
  }

  return date.toISOString();
}export function dateRfc7231Serializer(date?: Date | null): string {
  if (!date) {
    return date as any;
  }

  return date.toUTCString();
}export function dateUnixTimestampSerializer(date?: Date | null): number {
  if (!date) {
    return date as any;
  }

  return Math.floor(date.getTime() / 1000);
}export function dateUnixTimestampDeserializer(date?: number | null): Date {
  if (!date) {
    return date as any;
  }

  return new Date(date * 1000);
}export function createPayloadToTransport(payload: BookingDraft) {
  return jsonBookingDraftToTransportTransform(payload)!;
}export function createPayloadToTransport_2(payload: MeetingTypeDraft) {
  return jsonMeetingTypeDraftToTransportTransform(payload)!;
}export function jsonArrayMeetingTypeToTransportTransform(
  items_?: Array<MeetingType> | null,
): any {
  if(!items_) {
    return items_ as any;
  }
  const _transformedArray = [];

  for (const item of items_ ?? []) {
    const transformedItem = jsonMeetingTypeToTransportTransform(item as any);
    _transformedArray.push(transformedItem);
  }

  return _transformedArray as any;
}export function jsonArrayMeetingTypeToApplicationTransform(
  items_?: any,
): Array<MeetingType> {
  if(!items_) {
    return items_ as any;
  }
  const _transformedArray = [];

  for (const item of items_ ?? []) {
    const transformedItem = jsonMeetingTypeToApplicationTransform(item as any);
    _transformedArray.push(transformedItem);
  }

  return _transformedArray as any;
}export function jsonMeetingTypeToTransportTransform(
  input_?: MeetingType | null,
): any {
  if(!input_) {
    return input_ as any;
  }
    return {
    id: input_.id,name: input_.name,description: input_.description,durationMinutes: input_.durationMinutes
  }!;
}export function jsonMeetingTypeToApplicationTransform(
  input_?: any,
): MeetingType {
  if(!input_) {
    return input_ as any;
  }
    return {
    id: input_.id,name: input_.name,description: input_.description,durationMinutes: input_.durationMinutes
  }!;
}export function jsonMeetingTypeDraftToTransportTransform(
  input_?: MeetingTypeDraft | null,
): any {
  if(!input_) {
    return input_ as any;
  }
    return {
    name: input_.name,description: input_.description,durationMinutes: input_.durationMinutes
  }!;
}export function jsonMeetingTypeDraftToApplicationTransform(
  input_?: any,
): MeetingTypeDraft {
  if(!input_) {
    return input_ as any;
  }
    return {
    name: input_.name,description: input_.description,durationMinutes: input_.durationMinutes
  }!;
}export function jsonSlotCalendarToTransportTransform(
  input_?: SlotCalendar | null,
): any {
  if(!input_) {
    return input_ as any;
  }
    return {
    timeZone: input_.timeZone,days: jsonArraySlotDayToTransportTransform(input_.days)
  }!;
}export function jsonSlotCalendarToApplicationTransform(
  input_?: any,
): SlotCalendar {
  if(!input_) {
    return input_ as any;
  }
    return {
    timeZone: input_.timeZone,days: jsonArraySlotDayToApplicationTransform(input_.days)
  }!;
}export function jsonArraySlotDayToTransportTransform(
  items_?: Array<SlotDay> | null,
): any {
  if(!items_) {
    return items_ as any;
  }
  const _transformedArray = [];

  for (const item of items_ ?? []) {
    const transformedItem = jsonSlotDayToTransportTransform(item as any);
    _transformedArray.push(transformedItem);
  }

  return _transformedArray as any;
}export function jsonArraySlotDayToApplicationTransform(
  items_?: any,
): Array<SlotDay> {
  if(!items_) {
    return items_ as any;
  }
  const _transformedArray = [];

  for (const item of items_ ?? []) {
    const transformedItem = jsonSlotDayToApplicationTransform(item as any);
    _transformedArray.push(transformedItem);
  }

  return _transformedArray as any;
}export function jsonSlotDayToTransportTransform(input_?: SlotDay | null): any {
  if(!input_) {
    return input_ as any;
  }
    return {
    date: input_.date,slots: jsonArraySlotToTransportTransform(input_.slots)
  }!;
}export function jsonSlotDayToApplicationTransform(input_?: any): SlotDay {
  if(!input_) {
    return input_ as any;
  }
    return {
    date: input_.date,slots: jsonArraySlotToApplicationTransform(input_.slots)
  }!;
}export function jsonArraySlotToTransportTransform(
  items_?: Array<Slot> | null,
): any {
  if(!items_) {
    return items_ as any;
  }
  const _transformedArray = [];

  for (const item of items_ ?? []) {
    const transformedItem = jsonSlotToTransportTransform(item as any);
    _transformedArray.push(transformedItem);
  }

  return _transformedArray as any;
}export function jsonArraySlotToApplicationTransform(
  items_?: any,
): Array<Slot> {
  if(!items_) {
    return items_ as any;
  }
  const _transformedArray = [];

  for (const item of items_ ?? []) {
    const transformedItem = jsonSlotToApplicationTransform(item as any);
    _transformedArray.push(transformedItem);
  }

  return _transformedArray as any;
}export function jsonSlotToTransportTransform(input_?: Slot | null): any {
  if(!input_) {
    return input_ as any;
  }
    return {
    startsAt: input_.startsAt,endsAt: input_.endsAt
  }!;
}export function jsonSlotToApplicationTransform(input_?: any): Slot {
  if(!input_) {
    return input_ as any;
  }
    return {
    startsAt: input_.startsAt,endsAt: input_.endsAt
  }!;
}export function jsonBookingDraftToTransportTransform(
  input_?: BookingDraft | null,
): any {
  if(!input_) {
    return input_ as any;
  }
    return {
    meetingTypeId: input_.meetingTypeId,guestName: input_.guestName,startsAt: input_.startsAt
  }!;
}export function jsonBookingDraftToApplicationTransform(
  input_?: any,
): BookingDraft {
  if(!input_) {
    return input_ as any;
  }
    return {
    meetingTypeId: input_.meetingTypeId,guestName: input_.guestName,startsAt: input_.startsAt
  }!;
}export function jsonBookingToTransportTransform(input_?: Booking | null): any {
  if(!input_) {
    return input_ as any;
  }
    return {
    id: input_.id,meetingTypeId: input_.meetingTypeId,meetingTypeName: input_.meetingTypeName,guestName: input_.guestName,startsAt: input_.startsAt,endsAt: input_.endsAt
  }!;
}export function jsonBookingToApplicationTransform(input_?: any): Booking {
  if(!input_) {
    return input_ as any;
  }
    return {
    id: input_.id,meetingTypeId: input_.meetingTypeId,meetingTypeName: input_.meetingTypeName,guestName: input_.guestName,startsAt: input_.startsAt,endsAt: input_.endsAt
  }!;
}export function jsonArrayBookingToTransportTransform(
  items_?: Array<Booking> | null,
): any {
  if(!items_) {
    return items_ as any;
  }
  const _transformedArray = [];

  for (const item of items_ ?? []) {
    const transformedItem = jsonBookingToTransportTransform(item as any);
    _transformedArray.push(transformedItem);
  }

  return _transformedArray as any;
}export function jsonArrayBookingToApplicationTransform(
  items_?: any,
): Array<Booking> {
  if(!items_) {
    return items_ as any;
  }
  const _transformedArray = [];

  for (const item of items_ ?? []) {
    const transformedItem = jsonBookingToApplicationTransform(item as any);
    _transformedArray.push(transformedItem);
  }

  return _transformedArray as any;
}
