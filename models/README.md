# FORGE - Step 1 Data Models

This folder defines the base clinical data entities for rule authoring.

## Files

- `types.ts`: TypeScript interfaces and enums for core entities.
- `schemas/patient-info.schema.json`: JSON Schema for patient data.
- `schemas/claim-info.schema.json`: JSON Schema for claim data.
- `schemas/drug-info.schema.json`: JSON Schema for drug reference data.
- `examples/sample-data.json`: Example payloads.

## Primary entities

- `PatientInfo`: demographics, enrollment, payer/provider linkage.
- `ClaimInfo`: medical/pharmacy claim details, diagnosis/procedure/service lines.
- `DrugInfo`: normalized drug catalog attributes (NDC/RxNorm-ready).
- `DrugClaimInfo` (in `types.ts`): prescription event record tied to patient/drug.

These models are structured to support Step 2 rule creation (e.g., gaps in care for diabetes screening, medication adherence, and preventive services).
