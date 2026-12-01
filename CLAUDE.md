# CLAUDE.md — Zakat Calculator

## 1. Project Overview

This project is a desktop Zakat calculator built with:

- **Rust** for core business logic and calculations.
- **Tauri** for the desktop application runtime and Rust–frontend integration.
- **React** for the user interface.
- **TypeScript** for type safety.
- **shadcn/ui** for reusable UI components.
- **Tailwind CSS** for styling.

The application helps users estimate their Zakat obligations according to the applicable guidance and fatwas of **Egypt's Dar Al-Ifta (دار الإفتاء المصرية)**.

### Primary objectives

1. Provide accurate, transparent, and explainable Zakat calculations.
2. Keep religious rules separate from UI and infrastructure code.
3. Make calculations deterministic and thoroughly tested.
4. Clearly communicate assumptions, eligibility conditions, and limitations.
5. Provide a simple, accessible, Arabic-first experience with proper RTL support.
6. Work locally as a desktop application without requiring a backend service for ordinary calculations.

---

## 2. Mandatory Development Principles

Claude MUST follow these principles when creating or modifying code.

### 2.1. Understand before modifying

Before implementing a feature:

1. Inspect the existing project structure.
2. Read the relevant source files and configuration.
3. Identify existing conventions and dependencies.
4. Understand the current implementation before changing it.
5. Avoid replacing existing code unnecessarily.

Do not assume that a file, component, dependency, or API exists without checking.

### 2.2. Keep changes focused

- Implement only what is necessary for the requested task.
- Avoid unrelated refactoring.
- Do not introduce unnecessary abstractions.
- Do not duplicate existing functionality.
- Preserve backward compatibility unless explicitly asked otherwise.
- Explain any architectural changes that affect multiple modules.

### 2.3. No invented functionality

- Never claim that a feature is implemented unless it actually exists.
- Never leave placeholder implementations presented as completed functionality.
- Do not silently ignore errors.
- Do not use hardcoded sample values in production calculations.
- Do not fabricate religious references or fatwas.

---

## 3. Architecture and Separation of Concerns

The application must follow a clean, maintainable architecture.

### 3.1. Rust Core

Rust owns the authoritative business rules and calculations.

It should contain:

- Zakat calculation logic.
- Nisab evaluation.
- Hawl eligibility evaluation.
- Asset classification.
- Monetary calculations and rounding rules.
- Input validation.
- Domain models and calculation results.

The calculation engine must not depend on Tauri, React, or UI-specific types.

### 3.2. Tauri Integration Layer

Tauri commands are responsible for communication between React and Rust.

Responsibilities:

- Receive validated frontend requests.
- Convert requests into domain inputs.
- Invoke application services.
- Return structured responses.
- Translate domain errors into stable application errors.

Tauri commands must remain thin.

Do not put Zakat calculation rules directly inside Tauri command handlers.

### 3.3. React Frontend

React is responsible for:

- Rendering the user interface.
- Managing temporary form state.
- Displaying calculation results.
- Showing validation messages.
- Managing user interaction.
- Providing Arabic and English localization.
- Supporting responsive layouts and RTL.

React must not independently implement authoritative Zakat calculations.

### 3.4. Suggested project structure

Follow the existing structure where possible. A reasonable target structure is:

```text
src/
  app/
    components/
    pages/
    hooks/
    providers/
    layouts/

  components/
    ui/
    zakat/

  features/
    zakat/
      components/
      hooks/
      services/
      types/
      validation/

  lib/
    utils/
    i18n/

  types/

src-tauri/
  src/
    main.rs
    lib.rs

    commands/
      mod.rs
      zakat_commands.rs

    domain/
      mod.rs
      asset.rs
      nisab.rs
      hawl.rs
      zakat.rs

    application/
      mod.rs
      zakat_calculator.rs

    errors/
      mod.rs

    models/
      mod.rs
      calculation_request.rs
      calculation_result.rs

  tests/
```

Do not create empty modules simply to match this structure. Add modules when they have a real responsibility.

---

## 4. Religious Rules and Sources

**This section is mandatory and takes precedence over implementation convenience.**

All religious rules must be based on documented Dar Al-Ifta Egypt guidance.

### 4.1. Authoritative references

The following fatwas are important references for the initial implementation:

| Reference | Subject |
|---|---|
| Fatwa 8073 — 31 October 2023 | Combining cash with trade inventory for Zakat calculation |
| Fatwa 7506 — 22 February 2023 | Monetary Nisab, 85 grams of 21-karat gold, Hawl, and Zakat rate |
| Fatwa 3221 — 14 December 2015 | Real estate purchased for trade and its Zakat treatment |
| Fatwa 8426 — 11 August 2024 | Selection of 21-karat gold as the monetary Nisab reference |

Official source: https://www.dar-alifta.org/

Use the official fatwa pages as the primary source. Do not rely exclusively on blogs, forums, or unofficial calculators.

### 4.2. Cash and commercial real estate proceeds

According to the guidance represented by Fatwa 8073:

- Cash and qualifying trade inventory may be combined for the Nisab calculation.
- The value of qualifying trade inventory is added to cash.
- When the combined amount reaches the applicable Nisab and the relevant Hawl conditions are fulfilled, Zakat is calculated at 2.5%.
- The application must not automatically treat every property as commercial inventory.

For the initial simplified real-estate workflow, follow the interpretation represented by Fatwa 3221:

- Distinguish property acquired for trade from property acquired for personal use, rental, or other purposes.
- Do not automatically include the market value of every unsold property.
- For the specific case addressed by the cited fatwa, the Zakat treatment is associated with selling the commercial property and calculating on its sale value, rather than simply treating its original purchase price as the Zakat base.
- If a user's circumstances do not clearly match the cited fatwa, show a clarification message instead of making an unsupported ruling.

**Important:** Do not generalize one fatwa's case-specific ruling to all real-estate situations.

### 4.3. Gold

Gold must be represented as a separate asset category in the initial calculator.

The application must distinguish:

- Gold weight.
- Karat/purity.
- Current gold price.
- Whether the gold is held for investment, trade, or personal use.
- Whether the relevant Nisab and Hawl conditions are fulfilled.

Do not assume that every form of personal jewelry has identical Zakat treatment.

Do not silently apply the cash Nisab or trade-inventory rules to all gold scenarios. Any rule about jewelry, investment gold, or gold used for trade must be supported by an appropriate religious reference.

### 4.4. Silver

Silver must also be represented as a separate asset category.

The application must distinguish:

- Silver weight.
- Purity.
- Current silver price.
- Relevant Nisab.
- Hawl eligibility.

Do not assume that gold and silver have identical Nisab thresholds.

The exact treatment must be configurable and documented against an authoritative source.

### 4.5. Zakat rate

Use 2.5% only when the applicable conditions are met.

The implementation must not calculate payable Zakat merely because the user entered an amount.

### 4.6. Hawl

Hawl means the passage of the relevant lunar year.

The application must:

- Make Hawl eligibility explicit.
- Avoid assuming that a Gregorian calendar year is equivalent to a lunar year.
- Avoid treating all assets as having the same acquisition date without justification.
- Allow the calculation model to represent relevant dates or an explicitly confirmed eligibility state.
- Clearly explain any simplifications made by the initial version.

Where different asset acquisition dates or complex circumstances affect the ruling, the application must not pretend that a single checkbox resolves every possible case.

### 4.7. Debts and essential needs

Debt deductions must not be implemented using an arbitrary universal rule.

Before supporting deductions:

1. Identify the relevant Dar Al-Ifta guidance.
2. Define which debts are deductible and under what conditions.
3. Document how the deduction is applied.
4. Add tests for the supported cases.
5. Explain limitations in the UI.

Do not automatically subtract every outstanding loan or financial obligation.

### 4.8. Religious uncertainty

If the application's rules do not cover a user's situation:

- Do not invent a ruling.
- Do not present an estimate as a definitive religious obligation.
- Explain what information is missing.
- Refer the user to Dar Al-Ifta for a personalized ruling.

Every implemented religious rule should have a source reference and a short explanation.

---

## 5. Domain Modeling

Use explicit domain types rather than passing unrelated primitive values throughout the application.

Suggested concepts:

```rust
struct Money {
    amount_minor: i64,
    currency: String,
}

struct GoldAsset {
    weight_grams: f64,
    karat: u8,
    purpose: GoldPurpose,
}

struct SilverAsset {
    weight_grams: f64,
    purity: f64,
}

enum GoldPurpose {
    PersonalUse,
    Investment,
    Trade,
}

struct ZakatCalculationRequest {
    cash: Money,
    commercial_property_sale_proceeds: Money,
    gold: Vec<GoldAsset>,
    silver: Vec<SilverAsset>,
    valuation_date: String,
}

struct ZakatCalculationResult {
    eligible_amount: Money,
    nisab_amount: Money,
    is_eligible: bool,
    zakat_rate: f64,
    zakat_due: Money,
}
```

These are conceptual examples, not mandatory final definitions. Adjust the models to the actual requirements.

### Modeling requirements

- Use explicit enums for asset categories and purposes.
- Avoid ambiguous field names such as `value`, `amount`, or `price` when a more specific name is available.
- Keep monetary values and asset weights in appropriate units.
- Avoid floating-point arithmetic for monetary totals.
- Define rounding behavior explicitly.
- Validate currency consistency before combining amounts.
- Never mix EGP with another currency without an explicit conversion rate and valuation timestamp.
- Keep market prices separate from user-entered asset quantities.

---

## 6. Calculation Engine Requirements

The calculation engine must be deterministic and independent of the UI.

### 6.1. Calculation flow

The application should follow a transparent sequence:

1. Validate the user's inputs.
2. Identify the relevant asset category and purpose.
3. Evaluate the applicable Nisab.
4. Evaluate Hawl eligibility.
5. Apply supported deductions, if any.
6. Determine the eligible Zakat base.
7. Calculate the payable amount using the applicable rate.
8. Return a detailed explanation of the calculation.

### 6.2. Initial asset grouping

The initial implementation should distinguish these groups:

**Group A — Combined cash and qualifying commercial property sale proceeds**

- Cash.
- Qualifying proceeds from selling real estate or land held for trade, where the cited ruling applies.
- One combined Nisab evaluation for the supported scenario.
- One applicable Zakat calculation.

**Group B — Gold**

- Evaluated according to its applicable gold rules.
- Must not be automatically combined with Group A without an authoritative ruling supporting that treatment.

**Group C — Silver**

- Evaluated according to its applicable silver rules.
- Must not be automatically combined with Group A or Group B without an authoritative ruling supporting that treatment.

### 6.3. Formula

For a supported eligible category:

```text
Zakat Due = Eligible Zakat Base × 0.025
```

For the combined cash and qualifying commercial property proceeds scenario:

```text
Combined Base = Cash + Qualifying Sale Proceeds
```

The Nisab test must use the applicable configured reference and valuation.

Do not hardcode a permanent EGP Nisab amount. The gold price changes over time.

### 6.4. Calculation transparency

Every result must explain:

- Assets included in the calculation.
- Assets excluded from the calculation.
- Nisab reference and amount.
- Hawl eligibility.
- Applicable rate.
- Final eligible amount.
- Final Zakat amount.
- Any assumptions or limitations.

The result must be reproducible from the displayed inputs and calculation rules.

---

## 7. Financial Precision and Validation

Financial correctness is critical.

### Mandatory rules

- Do not use Rust `f32` or `f64` for currency calculations.
- Use integer minor currency units or an appropriate decimal arithmetic library.
- Define rounding behavior explicitly.
- Do not round intermediate values unnecessarily.
- Validate all user-entered numbers.
- Reject negative weights, prices, and monetary amounts unless a specifically documented business rule permits them.
- Reject invalid karat and purity values.
- Prevent overflow.
- Handle zero values safely.
- Avoid division by zero.
- Validate exchange rates and market prices before use.

### Example

If the user enters:

```text
Eligible amount = 100,000 EGP
Zakat rate      = 2.5%
```

Then:

```text
Zakat due = 2,500 EGP
```

Tests must verify the result and its rounding behavior.

---

## 8. Rust Best Practices

- Use stable Rust unless a feature requires otherwise.
- Prefer ownership and borrowing over unnecessary cloning.
- Avoid `unwrap()` and `expect()` in production execution paths.
- Use `Result<T, E>` for recoverable failures.
- Define meaningful domain errors.
- Keep functions small and focused.
- Prefer immutable data where possible.
- Use enums instead of loosely defined string values.
- Document public APIs and non-obvious business rules.
- Avoid unnecessary dependencies.
- Keep unsafe Rust out of the calculation engine.
- Run `cargo fmt` and `cargo clippy` regularly.

Do not expose internal implementation details through error messages shown to users.

---

## 9. Tauri Best Practices

- Keep Tauri commands thin.
- Validate input on the Rust side even if the frontend already validates it.
- Expose only commands required by the frontend.
- Use typed request and response structures.
- Do not expose filesystem or shell capabilities unnecessarily.
- Apply least-privilege principles to Tauri capabilities.
- Avoid broad permissions.
- Keep secrets out of frontend code and application logs.
- Handle command failures explicitly.
- Do not execute arbitrary shell commands from user input.

Review Tauri permissions and capabilities whenever adding a plugin or new native feature.

---

## 10. React and TypeScript Best Practices

- Use TypeScript strict mode.
- Avoid `any`.
- Prefer small, reusable components.
- Separate UI components from domain and API integration logic.
- Use controlled forms where appropriate.
- Keep form validation consistent with Rust validation.
- Avoid duplicating business calculations in React.
- Avoid unnecessary global state.
- Use React hooks correctly.
- Use stable keys in rendered lists.
- Handle loading, empty, error, and success states.
- Keep components accessible.

Frontend calculations may be used for display previews only when clearly identified as previews. The Rust engine remains authoritative.

### Component organization

Prefer feature-oriented organization:

```text
features/zakat/
  components/
  hooks/
  services/
  types/
  validation/
```

Do not create giant page components containing all forms, calculations, and presentation logic.

---

## 11. shadcn/ui and Design System

Use shadcn/ui components consistently.

Prefer existing components before introducing custom implementations.

Common components include:

- Button
- Card
- Input
- Label
- Select
- Checkbox
- Radio Group
- Tabs
- Dialog
- Alert Dialog
- Tooltip
- Popover
- Calendar
- Table
- Separator
- Alert
- Skeleton
- Sonner / Toast

### UI requirements

- Use clear labels and descriptions.
- Avoid unnecessarily complex forms.
- Show validation close to the relevant field.
- Use confirmation dialogs for destructive actions.
- Use accessible keyboard navigation.
- Maintain consistent spacing and typography.
- Use design tokens instead of arbitrary colors.
- Avoid excessive visual decoration.

### Arabic and RTL

Arabic is the primary language.

The application must:

- Support RTL layout correctly.
- Use `dir="rtl"` where appropriate.
- Ensure forms and navigation work in RTL.
- Handle mixed Arabic and Latin numbers correctly.
- Keep currency formatting localized.
- Support English as an additional language.
- Avoid hardcoded user-facing strings inside business logic.

Do not assume that changing text alignment alone is sufficient for RTL support.

---

## 12. Market Prices and Data Sources

Gold, silver, and currency prices are time-sensitive.

- Never invent market prices.
- Never present hardcoded sample prices as current prices.
- Identify the price source.
- Display the price timestamp.
- Display the applicable currency and unit.
- Allow manual price entry when live pricing is unavailable.
- Clearly distinguish manually entered prices from retrieved prices.
- Handle unavailable or stale prices.
- Do not silently reuse an outdated price.

The calculation engine must receive explicit valuation inputs. It must not depend on an uncontrolled network request.

---

## 13. Error Handling

Use structured errors.

Examples:

```rust
enum ZakatError {
    InvalidAmount,
    InvalidWeight,
    InvalidPurity,
    UnsupportedCurrency,
    MissingNisabPrice,
    InvalidHawlInformation,
    UnsupportedAssetScenario,
    CalculationOverflow,
}
```

The actual error model may differ, but it must:

- Identify the failure category.
- Avoid leaking internal details.
- Provide actionable messages where possible.
- Allow the frontend to handle errors consistently.

Do not convert every error into a successful response containing a zero Zakat amount.

---

## 14. Testing Strategy

Testing is mandatory for every calculation rule and every important behavior.

### 14.1. Rust unit tests

Test:

- Nisab evaluation.
- Hawl evaluation.
- Cash calculations.
- Commercial property proceeds calculations.
- Combined cash and proceeds calculations.
- Gold calculations.
- Silver calculations.
- Zakat rate.
- Rounding.
- Invalid inputs.
- Unsupported scenarios.
- Boundary values.

### 14.2. Important calculation scenarios

At minimum, test:

1. Eligible cash below Nisab.
2. Eligible cash exactly at Nisab.
3. Eligible cash above Nisab.
4. Cash combined with qualifying property sale proceeds.
5. Combined amount below Nisab.
6. Combined amount exactly at Nisab.
7. Hawl not completed.
8. Hawl completed.
9. Gold below its applicable Nisab.
10. Gold at its applicable Nisab.
11. Silver below its applicable Nisab.
12. Silver at its applicable Nisab.
13. Invalid negative values.
14. Invalid gold karat.
15. Invalid silver purity.
16. Missing or invalid market prices.
17. Currency mismatch.
18. Monetary rounding and overflow.

Do not assume the expected result for a scenario until its religious rule is documented.

### 14.3. Frontend tests

Test:

- Form validation.
- Input formatting.
- Arabic and RTL behavior.
- Error messages.
- Calculation result rendering.
- Loading and empty states.
- Communication with Tauri commands.

### 14.4. Integration tests

Verify the complete flow:

```text
React Form
    ↓
Tauri Command
    ↓
Rust Application Service
    ↓
Zakat Domain Engine
    ↓
Calculation Result
    ↓
React Result Display
```

The frontend and Rust engine must agree on request and response types.

---

## 15. Documentation Requirements

Documentation must be maintained as the project evolves.

Keep the README updated with:

- Project purpose.
- Technology stack.
- Prerequisites.
- Installation instructions.
- Development setup.
- Build instructions.
- Test instructions.
- Project structure.
- Supported Zakat scenarios.
- Known limitations.

Religious rules should have dedicated documentation.

Suggested file:

```text
docs/
  zakat-rules.md
  religious-references.md
  architecture.md
  calculation-examples.md
```

For each religious rule, document:

- Rule identifier.
- Applicable asset category.
- Summary of the rule.
- Official source.
- Fatwa number.
- Publication date.
- Implementation location.
- Relevant tests.
- Known limitations.

Never update a religious rule without updating its source documentation and tests.

---

## 16. Dependency Management

- Prefer actively maintained packages.
- Avoid adding dependencies for trivial functionality.
- Review dependency licenses and security implications.
- Pin or lock dependencies appropriately.
- Do not introduce duplicate libraries with overlapping responsibilities.
- Explain why a new dependency is needed.
- Keep Rust and JavaScript dependency versions compatible.

Use the existing package manager and lockfiles.

Do not manually edit generated dependency metadata unless necessary.

---

## 17. Security and Privacy

Although this application primarily performs local calculations:

- Do not collect unnecessary personal information.
- Do not transmit financial inputs without explicit user consent.
- Avoid logging personal financial values.
- Do not store sensitive data in plaintext without a clear requirement.
- Validate data at trust boundaries.
- Keep Tauri permissions minimal.
- Treat external price sources as untrusted input.
- Do not embed API secrets in frontend bundles.

If local persistence is introduced, document what is stored and how users can delete it.

---

## 18. Performance and Maintainability

- Keep calculations fast and deterministic.
- Avoid unnecessary React re-renders.
- Avoid unnecessary state duplication.
- Do not optimize prematurely.
- Prefer readable code over clever code.
- Keep domain logic independent of infrastructure.
- Make important business rules easy to locate.
- Avoid deeply nested conditional logic.
- Use meaningful names.

---

## 19. Required Workflow for Every Feature

When implementing a feature, follow this sequence:

1. Inspect the relevant code and documentation.
2. Understand the requirement.
3. Identify whether it affects religious rules, domain logic, UI, or infrastructure.
4. Check whether an authoritative religious source is required.
5. Define or update domain models if necessary.
6. Implement the Rust business logic.
7. Add or update unit tests.
8. Implement the Tauri integration if needed.
9. Implement the React and shadcn/ui components.
10. Add frontend or integration tests.
11. Update documentation.
12. Run formatting, linting, and tests.
13. Review the final diff for unrelated changes.

Do not skip tests because the requested change appears small.

---

## 20. Definition of Done

A feature is complete only when:

- [ ] Requirements are implemented.
- [ ] Architecture and separation of concerns are respected.
- [ ] Religious rules are backed by documented authoritative references, where applicable.
- [ ] Rust validation is implemented.
- [ ] Monetary precision is handled correctly.
- [ ] Unit tests are added or updated.
- [ ] Frontend tests are added where appropriate.
- [ ] RTL and accessibility are considered.
- [ ] Errors are handled explicitly.
- [ ] Documentation is updated.
- [ ] Formatting and linting pass.
- [ ] Relevant tests pass.
- [ ] No unrelated files or functionality were changed.
- [ ] No unsupported religious ruling is presented as definitive.

---

## 21. Commands to Verify the Project

Use the commands supported by the actual repository.

Typical Rust checks:

```bash
cargo fmt --all -- --check
cargo clippy --all-targets --all-features -- -D warnings
cargo test
```

Typical frontend checks:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Typical Tauri development command:

```bash
npm run tauri dev
```

Check `package.json` and the Rust workspace configuration before assuming these scripts or commands exist.

If a command fails, report the actual error. Do not claim that verification passed when it did not.

---

## 22. Final Instructions to Claude

Always prioritize:

1. Religious accuracy and transparent limitations.
2. Financial calculation correctness.
3. Security and privacy.
4. Clean architecture.
5. Type safety.
6. Testability.
7. Maintainability.
8. User experience.

**Never sacrifice religious correctness or financial accuracy for implementation convenience.**

When a religious rule is ambiguous, stop and identify the ambiguity rather than inventing a calculation.

When a requirement conflicts with an existing architectural decision, explain the conflict and propose the smallest maintainable solution.

When finishing a task, provide a concise summary of:

- What changed.
- Important implementation decisions.
- Tests executed and their actual results.
- Documentation updated.
- Known limitations or unresolved questions.
