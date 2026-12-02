#!/usr/bin/env python3
"""Read sanitized BDSPro request logs from stdin; report route latency quantiles."""
import collections
import math
import re
import sys

pattern = re.compile(r'\bmethod=(\S+) route="([^"]*)" status=(\d+) duration_ms=(\d+)')
groups = collections.defaultdict(list)
errors = collections.Counter()
for line in sys.stdin:
    match = pattern.search(line)
    if not match:
        continue
    method, route, status, duration = match.groups()
    key = (method, route)
    groups[key].append(int(duration))
    errors[key] += int(int(status) >= 500)

def percentile(samples, fraction):
    return samples[math.ceil(len(samples) * fraction) - 1]

print(f"{'METHOD':<8} {'ROUTE':<48} {'N':>8} {'5XX':>6} {'P50 ms':>9} {'P95 ms':>9}")
for key, samples in sorted(groups.items()):
    samples.sort()
    method, route = key
    print(f"{method:<8} {route:<48} {len(samples):>8} {errors[key]:>6} "
          f"{percentile(samples, .50):>9} {percentile(samples, .95):>9}")
