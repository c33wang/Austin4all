# Spec Delta

## Purpose

Works out which place a resident is in from their ZIP code, so that the answer covers the programs for the right county. Residents outside Central Texas are sent to 2-1-1.

## ADDED Requirements

### Requirement: ZIP is the only location collected
The system SHALL ask for a 5-digit ZIP code as the resident's location. It MUST NOT ask for or store a street address, name, or any other personal detail.

#### Scenario: Resident enters a ZIP
- **WHEN** a resident submits a valid 5-digit ZIP
- **THEN** the system stores only the ZIP and the resolved county

#### Scenario: Malformed ZIP
- **WHEN** a resident enters something other than 5 digits
- **THEN** the system asks for the ZIP again and stores nothing

### Requirement: ZIP resolves to a service-area county
The system SHALL resolve a ZIP to a county with a bundled ZIP-to-county table that covers Travis, Williamson, Hays, Bastrop, and Caldwell counties. It MUST NOT use a model's memory to decide the county.

#### Scenario: ZIP inside one county
- **WHEN** the ZIP maps to exactly one service-area county
- **THEN** the system uses that county without asking

### Requirement: County is confirmed for ZIPs that cross county lines
When a ZIP maps to more than one county, the system SHALL ask the resident which county they live in before any research. The choices are limited to the counties that ZIP maps to.

#### Scenario: Border ZIP
- **WHEN** a resident enters a ZIP that maps to both Travis and Williamson counties
- **THEN** the system asks "Which county do you live in?" offering Travis and Williamson, and runs no search until one is chosen

### Requirement: Out-of-area ZIPs get the fallback only
A ZIP that is not in the table SHALL get the existing English and Spanish out-of-area message, with 911 and 2-1-1. No research or AI call is made.

#### Scenario: Houston ZIP
- **WHEN** a resident enters 77002
- **THEN** the response contains the out-of-area message with 2-1-1 and 911, and no search or model call is made
