# Exoplanet Hunters

The Kepler analyzer compares lightweight machine learning predictions with NASA catalog dispositions. It runs locally in the browser using bundled data and a trained gradient-boosted model. No API key or TensorFlow installation is needed for Kepler.

## Run locally

```sh
cd EXOPLANET-HUNTERS-Frontend
npm ci
npm start
```

Open http://localhost:3000 and enter **10797460**. Try **2309585** to see a false alarm.

[Presentation notes, source data, test results and reproduction instructions](kepler/README.md)

The model agreed with 1,443 of 1,561 labeled test records (92.4%). This measures classification of published Kepler signals. Discovering planets from raw light curves and confirming candidates require separate validation.

## Earlier research pipeline

Longer IDs (9+ digits) route to an experimental TESS service. ID length is a routing convention and may misidentify short TIC numbers. The TESS service requires external AstroNet weights and uses synthetic training examples for its downstream classifier. Its accuracy is unknown. The archived PDFs and [historical setup notes](LEGACY_PIPELINE.md) predate this evaluation. Their claims and scores are unverified.
