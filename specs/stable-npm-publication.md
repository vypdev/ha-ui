# Prepare guarded stable npm publication for the 0.1.0 cohort

- Status: Draft
- Catalog capability: shared-ui-foundation

## 1. Executive summary

This companion prepares a guarded stable npm route for the shared UI package cohort while retaining `specs/shared-ui-foundation.md` as the owner of the product contract, component behavior, and Gateway and Domus adoption gates. For an eligible stable tag, the proposed route publishes Core and all four framework adapters together at the `latest` dist-tag, using the reviewed CI artifact and the established registry byte checks. Publication requires separate accepted Gateway and Domus evidence for the same candidate ID; absent, stale, or mismatched evidence or absent OIDC blocks a write, and a denied npm write prevents a complete claim. Merging this route and its tests prepares publication but does not create a tag or publish a version.

```text
Stable tag -> verified master candidate and exact cohort -> OIDC and consumer-evidence gates -> npm rights on writes -> latest publication
```

This is a prospective route, not a claim that stable publication or consumer acceptance has occurred.

## 2. Problem, current behavior, and evidence

### Problem

The existing publication path serves prereleases. The requested stable route needs to make the exact five-package cohort and its authorization gates explicit, so a stable version cannot be published from unreviewed bytes or before both consumers have accepted the same candidate. This is release-operator behavior; it does not change the library’s consumer-facing API or replace either application's adoption work.

### Current behavior and evidence

In the selected source, `.github/workflows/npm_release.yml` receives tags matching `v*-next.*`, selects a successful `ci_check.yml` run for the same commit on `master`, downloads the candidate artifact for that run, and invokes the prerelease publication policy. It requests `id-token: write` in the `npm` environment and passes an OIDC-context boolean to that policy. Publication uses the `next` dist-tag. `tooling/npm-prerelease.mjs` accepts only prerelease tags and calls the shared publication policy with `channel: 'next'` and no Gateway or Domus evidence. `tooling/packaging.mjs` defines the five package coordinates and its lower-level policy requires both Gateway and Domus IDs to equal the candidate ID for a non-preview publication; it also checks candidate identity and archive bytes and records registry observations before publishing.

The selected project declares `pnpm@10.34.0` and Node `>=24.20.0 <25` in `package.json`. Those declarations establish the package manager and runtime constraints, not a stable-publication verification command. The source reviewed here does not establish an invocation that verifies this companion’s format, reciprocal catalog ownership, or generated view, nor does it establish live external npm rights configuration. The issue narrative reports a prior successful prerelease run, but that external run and any changed external configuration are not independently evidenced by the selected files. Treat them as unverified here. The retained delivery companion also states that publication rights and consumer acceptance are gates, not completed evidence, in `specs/shared-ui-framework-delivery.md`.

## 3. Actors, surfaces, and terminology

The publication owner reviews the candidate and authorizes a release; repository CI selects and supplies the candidate evidence; Gateway and Domus maintainers provide their separate acceptance evidence through their owning work. The workflow, its checks and summary, the npm registry result, and the retained specifications are the relevant operator surfaces.

A **candidate** is the identified package cohort built from a source revision and lock. A **candidate ID** binds that record to the cohort’s package versions and bytes. **Gateway evidence** and **Domus evidence** are separate acceptance identifiers; each must match that candidate ID. A **stable tag** identifies the intended stable version, and its version must agree with the candidate version. **`latest`** is the stable npm dist-tag; **`next`** remains the prerelease dist-tag. A **published cohort** means the exact package bytes have been observed at their registry coordinates; publication alone does not mean Gateway or Domus adoption is complete.

## 4. Goals, non-goals, and fixed invariants

### Goals

- Prepare a stable route for the exact Core and four-adapter cohort, published together under `latest` from the reviewed CI artifact after candidate, tag/version, evidence, OIDC, and registry-byte checks succeed; npm enforces publisher rights on each required write.
- Require separate accepted Gateway and Domus evidence whose identifiers both match the same candidate ID. Missing, stale, or mismatched evidence, a tag/version mismatch, absent OIDC rights, or conflicting registry bytes blocks publication.
- Preserve the existing prerelease `next` behavior while enabling the guarded stable route.
- Keep route readiness separate from release execution: merging the route and its tests does not create a tag or publish a version.

### Non-goals

This companion does not perform a stable release, create a tag, assert that external npm Trusted Publisher configuration is currently correct, or supply Gateway or Domus acceptance. Those acceptance activities remain separate work under the retained owner and consumer projects. It does not redefine the shared component contract or its existing cases.

### Fixed invariants

The five packages remain one exact cohort: no partial or substituted candidate may be reported as a successful stable publication. Both consumer evidence identifiers must match the candidate ID independently; one receipt cannot stand in for the other. Any failed or indeterminate authorization, evidence, identity, or registry-byte check fails closed before the affected publication. OIDC availability is checked on each stable execution; npm enforces Trusted Publisher rights on each write. There is no read-only npm rights preflight for this OIDC route. A denied write cannot produce a complete cohort claim. If all exact versions already exist, an idempotent retry performs no npm write and therefore cannot recheck those rights. The `next` route continues to use its prerelease behavior. Readiness of code and tests has no release side effect. Existing foundation goals, cases, and adoption gates remain authoritative in `specs/shared-ui-foundation.md`; this companion adds no product goal that relaxes or replaces them.

| Requirement | Behavior |
| --- | --- |
| SDD-I122-U1-R1 | For a stable v0.1.0 tag at a CI-verified master commit, publish Core and all four framework adapters together as one exact cohort under the latest dist-tag through npm Trusted Publishing, reusing the reviewed CI artifact and prerelease registry byte checks. |
| SDD-I122-U1-R2 | Block stable publication unless the same candidate ID has separate accepted Gateway and Domus evidence, and fail closed for missing, stale, or mismatched evidence; mismatched tag and version; absent OIDC; a denied npm write; or registry hash conflicts. |
| SDD-I122-U1-R3 | Retain the prerelease next publication behavior while enabling the guarded stable route. |
| SDD-I122-U1-R4 | Keep route readiness separate from release execution: merging the route and its tests must not create a tag or publish a version. |

## 5. Current versus proposed product journey

The existing prerelease route accepts `v*-next.*` tags and publishes with the `next` dist-tag through `.github/workflows/npm_release.yml`. This companion adds a guarded route for a future stable `v0.1.0` candidate at a CI-verified `master` commit. It publishes Core and the Angular, React, Svelte, and Vue adapters together under `latest`, using the reviewed CI artifact and the registry byte checks already used for prereleases. The route retains the same repository, workflow, `npm` environment, and `id-token: write` permission; each execution checks OIDC availability and each required npm write enforces the current publisher rights. A denied write blocks a complete publication claim. Separate accepted Gateway and Domus evidence for the same candidate ID is required before stable publication. Merging this route and its tests prepares the path only: it creates no tag and publishes no version.

## 6. Functional behavior and state model

For a stable candidate, the workflow must identify a successful CI run for the tagged commit on `master`, retrieve that run’s reviewed candidate artifact, and validate the tag/version identity and complete five-package cohort. Publication policy must require separate Gateway and Domus evidence, each accepted and equal to the candidate ID. Missing, stale, or mismatched evidence; mismatched tag and version; absent OIDC rights; or registry bytes that conflict with the candidate all block the stable route. The existing policy in `tooling/packaging.mjs` already rejects stable candidates unless both evidence identifiers match the candidate ID; the proposed route must preserve and use that policy. Stable publishing uses `latest`; prerelease behavior continues to use `next` through `tooling/npm-prerelease.mjs` and the installed workflow.

The operator-visible outcome distinguishes a blocked attempt before publication from a complete cohort. It identifies the candidate and reason for blocking, reports whether any package publication was observed, and provides the workflow run and artifact for inspection. Recheck OIDC availability and evidence on every execution; npm checks current publisher rights when a write is needed. A failed gate must stop before publishing. Retrying after a registry observation must apply the existing byte checks and must not overwrite a conflicting version. The route test must exercise the proposed stable tag pattern with the same workflow, repository, npm environment, and OIDC permission, and verify that a denied npm write cannot produce a complete publication claim. This preparation and its tests do not themselves create a tag or publish a version.

## 7. User-facing configuration

This companion adds no end-user configuration. The release channel is selected by the tag pattern: prerelease tags retain the `next` channel, while the proposed stable tag uses `latest`. The repository, workflow, npm environment, and OIDC permission are fixed publication identity inputs, not per-run user choices. OIDC availability must be checked for each execution; npm checks publisher rights on each write. Absent OIDC or a denied write fails closed. Gateway and Domus evidence identifiers are separate required inputs for stable eligibility and must each equal the same candidate ID. These publication safety rules are not configurable.

## 8. Clean Architecture design

Keep release eligibility and cohort validation in the pure publication policy in `tooling/packaging.mjs`; it owns package membership, candidate identity, evidence equality, and registry digest conflict decisions. The five package coordinates are `@vypdev/ha-ui`, `@vypdev/ha-ui-angular`, `@vypdev/ha-ui-react`, `@vypdev/ha-ui-svelte`, and `@vypdev/ha-ui-vue`. The workflow `.github/workflows/npm_release.yml` owns CI-run selection, artifact retrieval, OIDC context, and invocation of publication. Registry observation and authenticated npm writes remain adapter responsibilities. Do not duplicate the evidence or byte-integrity policy in workflow conditionals.

The current prerelease entrypoint, `publishNpmPrerelease` in `tooling/npm-prerelease.mjs`, explicitly accepts only `-next.N` tags and calls the shared publication policy with channel `next` and no consumer evidence. The stable route needs a stable-aware entrypoint or equivalent narrow workflow orchestration that preserves the shared policy and selects `latest`; it must not weaken prerelease validation. Keep package archives and candidate metadata from the reviewed CI artifact as the publication inputs. Workflow tests must structurally verify tag/version matching, the complete cohort, evidence gates, OIDC checks, and fail-closed behavior after a denied npm write. Merging the implementation and tests must not trigger a tag or publication.

## 9. UI/UX and content contract

The stable route is an operator-facing release action. Its status and next action MUST be visible in the GitHub Actions run summary: identify the tag, source commit, candidate ID, and whether publication is blocked, in progress, partially observed, or complete. A blocked run MUST name the failed gate and the corrective owner action without exposing credentials. A completed run MUST identify each cohort package, exact version, and observed digest. Use descriptive links to the run, source commit, candidate artifact, and package results where available; keep technical diagnostics after the plain-language status. These messages are English in this issue’s locale and MUST remain readable on narrow screens with headings and text that do not rely on color alone.

Example blocked summary: “Stable publication blocked. No package was published. Gateway and Domus evidence for candidate `<candidate-id>` is required and must be separately accepted. Add or correct the reviewed evidence, then rerun the guarded workflow. Inspect the candidate artifact and run details.” Example partial summary: “Publication incomplete. The listed package versions and digests were observed; remaining packages are not confirmed. Do not treat the cohort as complete. Review the per-package results and recover using the same accepted candidate.” Example complete summary: “Stable cohort published. All five packages were observed at the exact candidate bytes under `latest`. Review each package result and digest before consumer adoption.” A retry MUST update the run’s existing summary or provide a bounded new run summary, without duplicate notification loops.

The retained product journey and component UX remain owned by `specs/shared-ui-foundation.md`; this companion adds only stable publication status and operator content. The proposed route keeps the existing workflow, repository, `npm` environment, and `id-token: write` permission identity described in the issue. The GitHub Actions run and workflow details are the inspection surfaces; no application-user UI changes are in scope.

## 10. Failure, recovery, and cleanup

The stable route MUST fail closed before any package write when the tag and candidate version do not match, the candidate is not tied to the CI-verified `master` commit, the candidate artifact or registry bytes conflict with the reviewed record, either consumer evidence is absent, stale, mismatched, or not separately accepted for the same candidate ID, or the execution lacks OIDC. A denied npm write MUST prevent a complete cohort claim. A failed authorization or registry observation MUST be reported as unknown or blocked, never as evidence that a version is absent or publication succeeded.

If publication stops after some packages, retain the exact per-package observed version and digest and report the cohort as incomplete. Recovery MUST inspect immutable registry versions and compare bytes to the accepted candidate before continuing; it MUST not overwrite an existing version, substitute another candidate, or claim cohort completion from partial results. The operator’s next action is to correct the failing gate or investigate the exact package result, then retry only through the guarded route against the same candidate. Existing prerelease `next` behavior remains available as specified by the retained owner and implemented in `tooling/npm-prerelease.mjs`.

The immutable owner `specs/shared-ui-framework-delivery.md` defines partial-cohort recovery principles and package integrity evidence. This delta adds the stable evidence and authorization gates without changing those retained recovery semantics.

## 11. Security, permissions, and privacy

Publication MUST use npm Trusted Publishing through the existing GitHub Actions identity: repository `vypdev/ha-ui`, workflow `.github/workflows/npm_release.yml`, environment `npm`, and OIDC permission `id-token: write`. Each stable execution MUST check OIDC availability; npm enforces current publisher rights on every required write. Prior successful publication does not prove that external configuration is unchanged. Block before publishing if OIDC is absent, and never report a complete cohort after a denied npm write. Do not print tokens, OIDC request values, or other credentials.

Treat tag names, candidate metadata, downloaded archives, registry metadata, and consumer evidence as untrusted inputs. Validate expected stable tag/version identity, candidate/source association, evidence identity and acceptance, package coordinates, and archive hashes before publication. Registry observations MUST validate package/version identity and archive origin and compare downloaded bytes with the reviewed artifact; malformed, unavailable, or conflicting observations fail closed. Logs and summaries MUST exclude secret values and avoid dumping raw evidence payloads. The route and its tests MUST not create a tag or publish merely because they are merged; release execution requires a later explicit stable tag event. These controls refine the retained security contract in `specs/shared-ui-foundation.md` and delivery constraints in `specs/shared-ui-framework-delivery.md`.

## 12. Observability and operational UX

The GitHub Actions run is the durable operational record. It MUST make the tag, source revision, candidate ID, per-package result, version, digest, and final cohort state inspectable, while keeping credentials and secret-bearing environment values out of logs and summaries. A stable run with an invalid candidate, absent OIDC, or denied npm write MUST have a clear blocked or partial result and actionable gate; a registry outage or malformed response MUST be distinguishable from a confirmed unpublished version. Partial publication MUST expose exactly which package results are observed and which remain unresolved. Completion is reported only after all five package versions and their `latest` tags are observed with bytes matching the accepted candidate.

Operational noise MUST be bounded: one concise summary per run, with detailed diagnostics in the relevant step output and no repeated comments or notifications. The designated publication owner investigates blocked rights or evidence and follows the exact per-package recovery record for partial outcomes. Existing npm publication implementation facts are evidenced by `.github/workflows/npm_release.yml`, `tooling/npm-prerelease.mjs`, and `tooling/packaging.mjs`; this prospective stable route does not claim that its checks already exist or have passed.

## 13. Compatibility, migration, rollout, and rollback

This is a guarded addition for stable `v0.1.0` publication of Core and the four framework adapters as one exact cohort under npm’s `latest` dist-tag. It reuses the reviewed CI artifact and the registry byte checks used by prereleases. The existing prerelease `next` route and its behavior remain available. No package version, consumer pin, or adoption state is migrated by this specification.

Merging the route and its tests establishes readiness only. It MUST NOT create a tag, publish a version, or imply Gateway or Domus acceptance. Actual stable publication is a later release operation and remains blocked until separate accepted Gateway and Domus evidence names the same candidate ID. A failed or partial stable publication is recovered using recorded exact versions and digests; immutable registry versions are never overwritten and no consumer promotion or complete-cohort claim follows partial success. The retained framework-delivery owner continues to govern broader adoption, migration, and rollback expectations in `specs/shared-ui-framework-delivery.md`.

## 14. Testing strategy and numeric budget

Use the immutable retained owner `specs/shared-ui-foundation.md` for existing test and coverage gates; this companion adds a minimum of one distinct case for the stable publication guard. The case exercises the proposed stable-tag route against absent OIDC and a denied npm write and keeps publication gated on separate accepted Gateway and Domus evidence for the same candidate ID. Treat it as one end-to-end assertion, not as proof of every individual failure branch. Verification must also cover the matching tag and version, OIDC availability and npm write denial, the exact five-package cohort, reuse of the reviewed CI artifact, and registry byte identity. The current workflow and prerelease entrypoint are `v*-next.*` and `next` only (`.github/workflows/npm_release.yml`, `tooling/npm-prerelease.mjs`); `tooling/packaging.mjs` contains stable-candidate Gateway/Domus ID checks, authorization failure handling, and registry identity conflict handling. Do not claim those existing checks establish the proposed stable route. No concrete invocation for this companion’s format, consistency, or product validation is established here; keep the required outcomes explicit and the invocation/prerequisite unverified. Section 19’s publication gates are: the specification satisfies the required format; internal and cross-document consistency is checked; reciprocal catalog ownership, paths, and evidence agree with the generated view. Structural counts and mappings do not establish semantic completeness or executed acceptance.

| Area | Minimum distinct cases | Behaviors/risks covered |
|---|---:|---|
| publication guard | 1 | Observable scenarios in the case inventory. |
| Total | 1 | Distinct inventory cases; repeated executions do not add cases. |

| Case ID | Area | Requirements | Scenario |
| --- | --- | --- | --- |
| inventory2-C01 | publication guard | SDD-I122-U1-R1, SDD-I122-U1-R2, SDD-I122-U1-R3, SDD-I122-U1-R4 | With the proposed stable tag pattern on the same workflow, repository, npm environment, and OIDC permission, verify each execution checks OIDC availability and that a denied npm write cannot produce a complete cohort claim. Stable publication remains gated on Gateway and Domus. |

## 15. Documentation and discoverability

Make the stable route understandable to release maintainers and reviewers: document the tag and version relationship, exact package cohort, `latest` destination, reviewed-artifact and registry-byte checks, required Gateway and Domus evidence, Trusted Publishing identity and permissions, blocked outcomes, and the fact that merging readiness does not execute a release. Include troubleshooting guidance for missing or stale evidence, mismatched identities, absent OIDC or denied npm writes, and registry conflicts. Explain that npm enforces current publisher rights on writes and there is no read-only OIDC rights preflight. Preserve prerelease `next` behavior. Use `specs/shared-ui-foundation.md` as the retained contract and `specs/stable-npm-publication.md` as the prospective companion. The companion is a proposed create; its path does not establish that it already exists. No consumer-facing documentation destination or validation invocation is established for this delta, so its concrete destination and prerequisite remain unverified.

| Path | Change |
| --- | --- |
| specs/stable-npm-publication.md | create |

[specs/stable-npm-publication.md](stable-npm-publication.md)

## 16. Acceptance scenarios

Given a proposed stable tag at a CI-verified `master` commit, the same workflow, repository, npm environment, and OIDC permission check OIDC availability on that execution; npm checks publisher rights on every required write. If a write is denied, the route cannot claim a complete cohort. Given accepted Gateway and Domus evidence with IDs equal to the candidate ID, matching tag and version, the reviewed artifact, and registry bytes matching the candidate hashes, the guarded route can publish Core and all four adapters as one cohort under `latest`. Given missing, stale, or mismatched consumer evidence, a tag/version mismatch, absent OIDC, a denied npm write, or a registry hash conflict, the route fails closed and reports the blocking condition without claiming a complete cohort. Given a prerelease candidate, the existing `next` publication behavior remains available. Given the route and its tests are merged without a stable tag, no version is tagged or published. The supplied case `inventory2-C01` checks absent OIDC, a denied npm write, and the continuing Gateway/Domus gate; it does not by itself establish every listed branch or a successful publication.

## 17. Requirements traceability

`SDD-I122-U1-R1` maps to the guarded stable cohort flow: exact five-package membership, `latest`, reviewed CI artifact, and prerelease registry-byte checks. `SDD-I122-U1-R2` maps to same-candidate separate Gateway and Domus acceptance, fail-closed evidence and identity checks, per-execution OIDC checks, npm rights enforcement on writes, and registry hash conflict handling. `SDD-I122-U1-R3` maps to retaining prerelease `next` publication. `SDD-I122-U1-R4` maps to route readiness being independent of tag creation and publication. Each requirement is exercised by the supplied end-to-end guard case `inventory2-C01`; its scenario directly asserts absent OIDC and a denied npm write cannot produce a complete cohort claim, while stable publication remains gated on Gateway and Domus. This single supplied case is not evidence that all enumerated paths have been independently tested. Retain the section 19 publication outcomes as explicit completion constraints: required-format satisfaction, internal and cross-document consistency, and agreement between reciprocal catalog ownership, paths, evidence, and generated view. These constraints do not add product goals or replace behavioral verification.

| Requirement | Cases |
|---|---|
| SDD-I122-U1-R1 | inventory2-C01 |
| SDD-I122-U1-R2 | inventory2-C01 |
| SDD-I122-U1-R3 | inventory2-C01 |
| SDD-I122-U1-R4 | inventory2-C01 |

## 18. Implementation sequence

1. Keep the retained contract and cases in `specs/shared-ui-foundation.md` and `specs/shared-ui-framework-delivery.md`; add this companion as a guarded stable-publication refinement. Preserve the prerelease `next` route while designing the stable route around the same reviewed CI artifact and registry byte checks. The current workflow accepts `v*-next.*` tags and publishes with `next`; `tooling/npm-prerelease.mjs` rejects stable tags.
2. Define stable tag/version matching, same-candidate Gateway and Domus evidence, registry hash conflict handling, and publication authorization as fail-closed policy. Keep evidence acceptance separate for each consumer. The existing prerelease workflow has `id-token: write` in its `publish` job and checks for OIDC request variables; that does not establish that external npm Trusted Publisher settings will remain valid for a future stable run.
3. Adapt the workflow to obtain a CI-verified `master` candidate, reuse its reviewed artifact, and publish Core plus all four framework adapters together under `latest` only after every guard passes. Verify exact registry bytes and report package-level outcomes so partial publication cannot be represented as a complete cohort. Preserve the existing `next` behavior.
4. Add or refine tests for the publication guard, including the same workflow/repository/environment/OIDC identity, per-execution OIDC availability and a denied npm write. The observable scenario is the publication guard case defined in the inventory; it requires blocking a complete publication claim after a denied write and retaining the Gateway and Domus evidence gate.
5. Keep route readiness distinct from release execution. Merging the route and tests must not create a tag or publish a version. Stable release execution remains future work after separate Gateway and Domus acceptance. The repository declares pnpm 10.34.0 and exposes ordinary check, test, build and package scripts in `package.json`; none is evidenced as specification/catalog validation. The concrete SDD and catalog validation invocation and prerequisites remain unverified.

## 19. Definition of Done

- [ ] Stable publication requires a stable `v0.1.0` tag whose version matches the candidate, a CI-verified `master` commit, the same reviewed artifact, and the complete five-package cohort published under `latest` through npm Trusted Publishing.
- [ ] The guard requires separate accepted Gateway and Domus evidence for the same candidate ID and fails closed for missing, stale or mismatched evidence; tag/version mismatch; absent OIDC; a denied npm write; or registry hash conflicts. Partial outcomes retain exact package observations and are never reported as a complete cohort.
- [ ] The existing prerelease `next` publication behavior remains available. Merging the guarded route and its tests creates no tag and publishes no version.
- [ ] The publication guard case in the inventory is preserved with its concrete assertions: on the proposed stable tag pattern and same workflow, repository, npm environment and OIDC permission, each execution checks OIDC availability; a denied npm write blocks a complete cohort claim; and stable publication remains gated on Gateway and Domus.
- [ ] The specification satisfies the required format; internal and cross-document consistency is checked; reciprocal catalog ownership, paths and evidence agree with the generated view. The catalog and generated view must register this companion under the existing owner without claiming implementation that has not been verified. The exact validation invocation and its prerequisites remain unverified; a script declaration alone is not evidence that validation ran or passed.
- [ ] The stable route and tests are reviewed and ready without executing a release. Actual publication and consumer acceptance remain subsequent outcomes governed by the retained owner contract.

## 20. References and decisions

- Issue: [#122](https://github.com/vypdev/ha-ui/issues/122), “Prepare guarded stable npm publication for the 0.1.0 cohort.”
- Retained owner contracts and cases: `specs/shared-ui-foundation.md` and `specs/shared-ui-framework-delivery.md`. This companion defines only the stable-publication delta; it does not replace their consumer-adoption gates.
- Selected-source evidence: `.github/workflows/npm_release.yml` currently receives `v*-next.*` tags, assigns `id-token: write` to the publish job, downloads a CI artifact, and invokes prerelease publication with `--tag next`. `tooling/npm-prerelease.mjs` validates the prerelease tag/version and uses channel `next`. `package.json` declares pnpm 10.34.0 and the workspace scripts; it does not evidence an SDD/catalog validation invocation.
- Decision: preserve prerelease publication while preparing an independently guarded stable route. A future stable publication requires separate accepted Gateway and Domus evidence for the same candidate, OIDC availability, publisher rights enforced on each required write, and matching registry bytes. Route readiness does not authorize or trigger release execution.
- Open validation detail: the concrete specification-format, cross-document consistency, reciprocal catalog and generated-view validation invocation and prerequisites are unverified in the selected source.
