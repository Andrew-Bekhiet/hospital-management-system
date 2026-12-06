# Clean code standard

Applies to every language in this repo. Reviewers cite rules by their heading.

## Names

- Name things after the domain words in the spec: patient, encounter, appointment, queue number, lab order, released result. One concept, one word, everywhere (no `client` in one file and `patient` in another).
- Booleans read as questions: `isCheckedIn`, `hasReleasedResult`.
- Functions are verbs that say the effect: `bookAppointment`, `releaseLabResult`. A name that needs `and` is two functions.

## Functions

- One level of abstraction per function. A function either coordinates steps or does one step.
- Early returns over nested `if`s. Keep nesting to two levels.
- At most 4 parameters; group the rest into an object.
- A function either changes state or answers a question, not both.

## Files

- One responsibility per file, named after what it holds. Keep files under 300 lines; past that, split by responsibility.
- Feature-first folders: everything about appointments lives together.

## Comments

- Write a comment only for the *why* the code cannot say: a rule from the spec, a workaround and its reason. Delete commented-out code; git remembers.

## Errors

- Fail loudly at the boundary: show the user the API's error message, log the detail. An empty `catch` is a bug.
- Validate input where it enters (form, request body), then trust it inside.

## Duplication

- A second copy is a smell, a third is a bug: extract it into the shared widget, helper or `api.js` function.

## Tests

- Test behaviour a user would notice (booking a taken slot is rejected), not private helpers.
- Every bug fix comes with the test that would have caught it.
