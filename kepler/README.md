# Kepler catalog classification

## Presentation walkthrough

Enter **10797460** and click Run analysis. Kepler-227 b and c have different periods and scores even though they share a star. Both catalog labels are confirmed. The model only receives measured features. The interface displays the archive label separately.

Repeat with **1430305** for a correctly rejected false positive, **2309585** for a false alarm (score 0.611), and **3749365** for a missed confirmed planet (0.145). All are test stars.

## Data and method

The [NASA Exoplanet Archive cumulative Kepler Objects of Interest table](https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query=select+*+from+cumulative&format=csv) supplied 9,564 signals. The frozen subset is in koi.csv. The original download had SHA-256 a85348f20082d24fb14d4a05a9a44c644b801998fad7cec36f8980eb1f0a69ab. Archive labels can change. See the [column definitions](https://exoplanetarchive.ipac.caltech.edu/docs/API_kepcandidate_columns.html).

We excluded 1,977 unresolved candidates from fitting and evaluation. We reserved all labeled objects whose KIC number is divisible by five for testing. This keeps signals from the same star together. The remaining 6,026 labeled signals trained a gradient-boosted ensemble of 120 shallow trees. The inputs are orbital period, duration, depth, transit signal-to-noise, impact parameter, stellar effective temperature, surface gravity, stellar radius and Kepler magnitude. Missing features take training medians. Identifiers, labels, names and vetting flags are excluded from the model.

## Results at a fixed 0.5 threshold

| NASA disposition | Predicted planet-like | Predicted false positive |
|---|---:|---:|
| Confirmed | 508 | 52 |
| False positive | 66 | 935 |

On 1,561 objects from 1,375 unseen stars, accuracy was 92.44%, precision 88.50%, recall 90.71% and ROC AUC 0.9723. Always guessing false positive would give 64.1% accuracy.

This is one retrospective split. Published fits and selection effects can encode information related to vetting. Confirmed objects may be easier to classify than unresolved ones. These scores are uncalibrated. They cannot establish the probability that a new candidate is real. No performance claim extends to TESS, uncataloged stars or detection in raw photometry.

## Reproduction

In a separate Python 3.12 environment, from the repository root, run

```sh
python -m pip install numpy==2.3.5 pandas==2.2.3 scikit-learn==1.8.0
python kepler/train.py
cd EXOPLANET-HUNTERS-Frontend
npm ci
CI=true npm test -- --runInBand
npm run build
```

The script regenerates the browser catalog and model from the frozen CSV. To refresh the snapshot, supply the full downloaded NASA CSV as the script's first argument and reevaluate before quoting any numbers.
