`openapi-3.0.json` is the OpenAPI document of dlm-server v0.10.0: several files per page from a plugin, on top of the
capture body's `refreshTaskId`, tasks with `archived` and the `browser.not_a_page` problem. To update, replace it with the release asset
`dlm_<version>_openapi-3.0.json` of a newer release and run `pnpm generate:api`; `pnpm check:api` (CI) fails when the
generated types do not match the spec.
