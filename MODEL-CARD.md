# CareFlow AI — Prototype Model Card

## Intended use
Hackathon demonstration of explainable patient-journey decision support: care routing, operational queue ETA, lab turnaround estimates, and appointment no-show risk.

## Models
- **Multinomial Naive Bayes:** bilingual symptom text → specialty category.
- **Random Forest Regressor:** queue features → expected waiting minutes.
- **Random Forest Regressor:** lab workload features → expected turnaround minutes.
- **Logistic Regression:** appointment history features → no-show probability.

## Queue features
Patients ahead, average consultation duration, doctor delay, minutes until scheduled time, checked-in state, paused queue state, historical no-show rate, and hour of day.

## Lab features
Samples ahead, machine availability, test complexity, urgent priority, staff on duty, and hour of day.

## Limitations
- Training data is synthetic/curated for prototype demonstration.
- No clinical validation or hospital deployment validation has been performed.
- Queue behavior can differ across hospitals and specialties.
- Specialty routing is deliberately broad and not a disease diagnosis.
- Ratings, prices, doctors and lab centers in the seed data are fictional demo content.

## Required production work
Institutional datasets, de-identification, bias/error analysis, external validation, calibration, clinical review, monitoring/drift detection, audit trails, privacy/security controls, and appropriate regulatory/legal review.
