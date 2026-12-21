# TypeSpec API contract and generated client

The MeetMe REST API is described in TypeSpec under `contract/`. The contract
covers Meeting types (list, create, get), the 14-day Berlin Slot calendar,
Booking creation with `201`/`Location` and `409` conflict, upcoming Booking
listing, and RFC 9457 Problem Details for `validation_failed`,
`meeting_type_not_found`, `slot_unavailable` and `unsupported_media_type`.

## Generation

Run the single generation command from the repository root:

```bash
mise run generate
```

It compiles `contract/main.tsp` once with the pinned TypeSpec toolchain and emits:

- OpenAPI 3 document: `contract/openapi/meetme.openapi.yaml`
- TypeScript client SDK: every file under `frontend/src/api/generated/`,
  including `package.json`, `tsconfig.json` and `src/**`

Both artifacts are checked in and must be reproducible byte-for-byte from the
TypeSpec source. Never edit the OpenAPI document or the generated SDK by hand:
change `contract/main.tsp` (or `contract/tspconfig.yaml`) and run
`mise run generate` again.

## Quality gate

`mise run check` includes the `check-contract` task. It recompiles the contract
into a temporary directory, compares every generated file byte-for-byte with
the checked-in OpenAPI document and SDK—including missing, modified, deleted
and unexpected untracked files—validates the OpenAPI document, compiles the
generated TypeScript SDK, and checks that production frontend code calls the
API only through the generated SDK. Any production frontend file may import
and use the generated SDK operations and client context directly; the SDK
usage check rejects direct `/api` paths, `fetch`, `XMLHttpRequest` and other
hand-written request APIs outside the fetch transport beneath the SDK. Test
code may still stub `fetch` beneath the SDK. The frontend typecheck and Vitest
suite also cover the generated SDK.

## Frontend adapter

`frontend/src/api/meetingTypes.ts` is a thin domain adapter over the generated
SDK. It maps generated `RestError` responses to the UI error types for `404`
`meeting_type_not_found`, `400` `validation_failed` field maps, `409`
`slot_unavailable` detail and network failures. Other production frontend
files may also import generated SDK operations directly. `frontend/src/api/httpTransport.ts`
only supplies the browser fetch transport context used by the generated
operations; it contains no contract paths or request/response types.

## Server generation decision

There is no suitable TypeSpec server generator for Java/Spring Boot (the
available server emitters target other runtimes), so server artifacts are not
generated. The Spring backend remains hand-written against the same contract
and is covered by HTTP integration tests. Real-server contract conformance is
checked by `backend/src/test/java/com/example/booking/ContractConformanceTest.java`:
it starts the Spring Boot application on a real HTTP port and compares the
status codes, required headers, content types and JSON bodies for every
operation (success and error cases) against the generated OpenAPI document
using `OpenApiContract`. Because these tests are part of the backend Maven test
suite, `mise run test` and `mise run check` run them on every quality gate. If a
suitable server generator is adopted later, its output must be produced by the
same `mise run generate` command so the single-command, stale-checked workflow
stays intact.
