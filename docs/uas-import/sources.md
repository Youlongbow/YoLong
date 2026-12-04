# UAS source and reuse register

Public pages show source names and original links. Licence administration is kept here.

|Source|Dataset|Reuse basis|Imported content|
|---|---|---|---|
|FAA|https://www.faa.gov/uas/resources/public_records/uas_sightings_report|US federal government public records|Individual sighting reports; workbook URL, sheet and row preserved. A sighting is not classified as an attack or violation.|
|NASA ASRS|https://asrs.arc.nasa.gov/docs/rpsts/uas.pdf|NASA public report set|50 de-identified voluntary report synopses, ACNs and month precision.|
|DroneLedger|https://droneincidents.com/api/v1/incidents.json|CC BY 4.0; DroneLedger (droneincidents.com)|Dossier headlines and summaries, edited and translated. Third-party quoted passages, images, assessments and predictions excluded.|
|EODI|https://droneobservatory.eu/en/methodology|CC BY 4.0; Lucas Alaniz Pintos, European Observatory of Drone Incidents; https://doi.org/10.48320/F2CA4AE9-B2D3-4B0F-8F58-6CFBDE30D39F|Event metadata and source links, edited and translated. Air-traffic ODbL data and inferred drone types excluded.|
|EODI conflict reports|https://droneobservatory.eu/datos/ucrania.json|Same EODI CC BY 4.0 compilation|Attributed party statements, reporting windows and reported counts. Records are bulletins, not independent counts of individual strikes.|
|Natural Earth|https://www.naturalearthdata.com/about/terms-of-use/|Public domain|Country boundaries; simplified for a local SVG map.|

## Downloaded but withheld

TBIJ Pakistan, Yemen, Somalia and Afghanistan spreadsheets were downloaded from the public Google Sheets linked at https://dronewars.github.io/data/. Their Notes tabs link CC BY-NC-ND 3.0. They are not translated or republished in this commercial-facing archive without a compatible permission. The Yemen/Somalia/Afghanistan tables also mix drones, crewed airstrikes and other operations and require row-level selection.

## Processing

`faa-snapshot.json.gz` contains 13,118 distinct FAA reports actually downloaded on 4 December 2026 from 28 official workbooks (13,134 source rows; 16 exact duplicates removed). It includes workbook SHA-256 receipts and original row references. It is an import fallback, outside the public build, when FAA denies requests from a runner. Fresh source rows take precedence. Import receipts distinguish snapshot recovery from new network downloads.

`scripts/uas-import.py` refreshes all available source rows without a year, country or record cap. Each source can fail independently; errors are recorded in `latest.json`. Cached raw bytes and SHA-256 download receipts remain outside the public build. English-to-Chinese translation uses an open Argos model locally through CTranslate2. No paid model API is used. Reviewed aviation translations are stored in `scripts/uas-translations.json`.

Source event dates, publication dates and reporting-window bounds are distinct. Day precision is not invented for month-only reports. Source corrections are retained as reported facts. Stable source IDs and conservative matching prevent repeated import; distinct reports at one place on one date remain distinct.

The complete source database remains at `content/uas-historical.json`. Public deployment uses content-addressed index and record shards listed in `/content/uas-release.json` to stay within static asset limits. Counts describe the archived records. Single events, sighting reports, statements and reporting-window summaries can be filtered separately.

The independent workflow runs at 08:00 and 20:00 Asia/Shanghai and on importer changes. It downloads, normalises, translates, validates, commits and verifies the publicly deployed records. It does not call or change other news collection programs.
