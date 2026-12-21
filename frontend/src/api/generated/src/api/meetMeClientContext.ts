import {
  type Client,
  type ClientOptions,
  getClient,
} from "@typespec/ts-http-runtime";

export interface MeetMeClientContext extends Client {

}export interface MeetMeClientOptions extends ClientOptions {
  endpoint?: string
}export function createMeetMeClientContext(
  options?: MeetMeClientOptions,
): MeetMeClientContext {
  const params: Record<string, any> = {
    endpoint: options?.endpoint ?? "http://localhost:8080"
  };
  const resolvedEndpoint = "{endpoint}".replace(/{([^}]+)}/g, (_, key) =>
    key in params ? String(params[key]) : (() => { throw new Error(`Missing parameter: ${key}`); })()
  );;return getClient(resolvedEndpoint,{
    ...options
  })
}
