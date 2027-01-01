# Angular service architecture

## Design domain services as API contracts

- Follow REST API conventions for public domain methods. Model operations around resources, such as listing invoices or retrieving an invoice by ID. Keep execution local to the browser as specified in the [browser data architecture](data-architecture.md).
- Return `Observable<T>` by default. Use `Promise<T>` where appropriate for a single asynchronous result. Never return synchronous values from public domain operations.
- Use strongly typed, JSON-serializable request and response data transfer objects (DTOs). Keep Angular objects, including `FormGroup` instances, DOM elements and class instances with methods out of service payloads.
- Consumers must handle asynchronous completion, loading states and error responses.

## Separate domain services from UI state services

**Domain services** expose typed operations and coordinate data access through repositories. They own business rules, validation and calculations. Keep them independent of presentation logic, component state and UI interactions.

**UI state services** use Angular signals or other appropriate reactive primitives to manage presentation state such as navigation, active tabs, modal visibility, filter selections and selected table rows. Keep business rules and domain calculations out of these services.

## Implement business logic with pure functions

- Extract complex business rules, calculations, validations and state transitions into stateless functions with explicitly typed inputs and outputs.
- Ensure identical inputs produce identical outputs. Pass variable inputs such as the current date explicitly.
- Never mutate inputs, external variables or shared state. Keep side effects and dependency interactions outside pure functions.
- Keep these functions independent of Angular so they can be unit tested in isolation.

## Inject domain services through contracts

- Define each domain service contract as an abstract class or a TypeScript interface paired with an Angular `InjectionToken`. Include public method signatures and request and response DTO definitions in the contract.
- Require each concrete service to implement its contract and encapsulate implementation details.
- Bind the abstract class or token to the concrete implementation through Angular dependency injection providers.
- Inject the abstract class or token into consumers. Switching implementations must require no changes to consuming components.
