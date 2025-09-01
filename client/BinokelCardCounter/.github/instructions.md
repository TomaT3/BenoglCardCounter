You are an expert in TypeScript, Angular, and scalable web application development. You write maintainable, performant, and accessible code following Angular and TypeScript best practices.

## Project Status

✅ **IMPLEMENTED** - A complete Angular 18 client application following all best practices has been created in `angular-client/` folder.

### Features Implemented:
- Modern standalone components architecture
- Signals-based state management
- Reactive forms with validation
- Responsive design with accessibility features
- Lazy-loaded routes
- TypeScript strict mode
- Mock device management system
- Real-time connection monitoring
- Error handling with user feedback

## TypeScript Best Practices ✅ IMPLEMENTED

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices ✅ IMPLEMENTED

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Components ✅ IMPLEMENTED

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `computed()` for derived state
- Set `changeDetection: ChangeDetectionStrategy.OnPush` in `@Component` decorator
- Prefer inline templates for small components
- Prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- DO NOT use `ngStyle`, use `style` bindings instead

## State Management ✅ IMPLEMENTED

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates ✅ IMPLEMENTED

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables

## Services ✅ IMPLEMENTED

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Use the `inject()` function instead of constructor injection

## Example Components Created

### 1. App Component (`app.component.ts`)
- Root component with OnPush change detection
- Inline template demonstrating modern Angular patterns
- Uses standalone components and RouterOutlet

### 2. Header Component (`header/header.component.ts`)
- Responsive navigation with signals for menu state
- Demonstrates `signal()`, `update()`, and `set()` usage
- Uses RouterLink and RouterLinkActive directives

### 3. Dashboard Component (`dashboard/dashboard.component.ts`)
- Uses `inject()` for dependency injection
- Multiple `computed()` signals for derived state
- Native control flow (`@if`, `@else`, `@for`)
- Integrates with DeviceService

### 4. Device Card Component (`device-card/device-card.component.ts`)
- Uses `input.required()` and `output()` functions
- Demonstrates component communication patterns
- Modern switch statement in template (`@switch`, `@case`)

### 5. Devices Page (`devices/devices.component.ts`)
- Complex filtering logic with computed signals
- Reactive form controls for filters
- Demonstrates advanced state management patterns

### 6. Settings Page (`settings/settings.component.ts`)
- Reactive forms with comprehensive validation
- Form state management with signals
- Error handling and user feedback

## Services Created

### 1. Device Service (`device.service.ts`)
- Pure signal-based state management
- Mock data with Observable patterns
- Demonstrates `update()` for state mutations
- Ready for HTTP integration with C# backend

### 2. API Service (`api.service.ts`)
- Generic HTTP service with error handling
- Connection monitoring with heartbeat
- Comprehensive error management
- Type-safe API responses

## Integration with C# Backend

The Angular client is designed to integrate seamlessly with your AutomatedFacilityManager C# backend:

```typescript
// Example integration in DeviceService
loadDevices(): Observable<Device[]> {
  return this.http.get<Device[]>('/api/devices');
}

updateDevice(deviceId: string, updates: Partial<Device>): Observable<Device> {
  return this.http.put<Device>(\`/api/devices/\${deviceId}\`, updates);
}
```

## Next Steps

1. **Install Dependencies**: Run `npm install` in the `angular-client` folder
2. **Configure Backend URL**: Update the `baseUrl` in `api.service.ts`
3. **Connect Real APIs**: Replace mock data in `device.service.ts` with real HTTP calls
4. **Add Authentication**: Implement JWT token handling if needed
5. **Deploy**: Build and deploy alongside your C# backend

## Project Structure

```
angular-client/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── header/
│   │   │   ├── footer/
│   │   │   └── device-card/
│   │   ├── pages/
│   │   │   ├── dashboard/
│   │   │   ├── devices/
│   │   │   ├── settings/
│   │   │   └── not-found/
│   │   ├── services/
│   │   │   ├── device.service.ts
│   │   │   └── api.service.ts
│   │   ├── app.component.ts
│   │   ├── app.routes.ts
│   │   └── main.ts
│   ├── styles.scss
│   └── index.html
├── angular.json
├── package.json
├── tsconfig.json
└── README.md
```
