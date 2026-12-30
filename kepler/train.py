"""Rebuild browser model and evaluation from the frozen NASA KOI columns."""
import json
from pathlib import Path
import sys

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import confusion_matrix, roc_auc_score

root = Path(__file__).resolve().parent
snapshot = root / 'koi.csv'
features = ['koi_period', 'koi_duration', 'koi_depth', 'koi_model_snr',
            'koi_impact', 'koi_steff', 'koi_slogg', 'koi_srad', 'koi_kepmag']
if len(sys.argv) == 2:
    columns = ['kepid', 'kepoi_name', 'kepler_name', 'koi_disposition'] + features
    pd.read_csv(sys.argv[1])[columns].sort_values('kepoi_name').to_csv(snapshot, index=False)
df = pd.read_csv(snapshot)
assert df.kepoi_name.is_unique
eligible = df.koi_disposition.isin(['CONFIRMED', 'FALSE POSITIVE'])
test = eligible & (df.kepid % 5 == 0)
train = eligible & ~test
assert not set(df.kepid[train]) & set(df.kepid[test])
x = df[features]
median = x[train].median()
x = x.fillna(median).astype(np.float32)
y = df.koi_disposition.eq('CONFIRMED')
model = GradientBoostingClassifier(n_estimators=120, max_depth=3, min_samples_leaf=12,
                                   learning_rate=0.07, random_state=42)
model.fit(x[train], y[train])
scores = model.predict_proba(x[test])[:, 1]
tn, fp, fn, tp = map(int, confusion_matrix(y[test], scores >= .5).ravel())
metrics = dict(train=int(train.sum()), test=int(test.sum()), stars=int(df.kepid[test].nunique()),
               tn=tn, fp=fp, fn=fn, tp=tp, auc=roc_auc_score(y[test], scores))
print(metrics)
print('Accuracy', (tn+tp)/len(scores), 'Precision', tp/(tp+fp), 'Recall', tp/(tp+fn))
print(df[test & (df.kepid == 10797460)].kepoi_name, scores[df.kepid[test]==10797460])
trees = []
for estimator in model.estimators_[:, 0]:
    t = estimator.tree_
    trees.append(np.column_stack([t.feature, t.threshold, t.children_left,
                                  t.children_right, t.value[:, 0, 0]*model.learning_rate]).tolist())
catalog = {}
for i, row in df.iterrows():
    catalog.setdefault(str(row.kepid), []).append(dict(
        koi=row.kepoi_name, name=row.kepler_name if pd.notna(row.kepler_name) else '',
        label=row.koi_disposition, split='Test' if test[i] else 'Training' if train[i] else 'Unlabeled',
        values=[v if pd.notna(v) else None for v in row[features]]))
p = y[train].mean()
out = root.parent / 'EXOPLANET-HUNTERS-Frontend/src'
for name, data in [('catalog', catalog), ('keplerModel', dict(metrics=metrics, trees=trees,
        median=median.tolist(), features=features, intercept=np.log(p/(1-p))))]:
    (out / (name+'.json')).write_text(json.dumps(data, allow_nan=False, separators=(',', ':'))+'\n')
