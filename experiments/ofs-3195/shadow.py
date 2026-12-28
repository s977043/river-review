"""Evaluate local JSON values only. No production gate integration."""
import re


def valid_set(values):
    return (isinstance(values, list)
            and all(isinstance(v, str) and v.strip() for v in values)
            and len(set(values)) == len(values))


def valid_score(value):
    return type(value) is int and 0 <= value <= 100


def valid_definition(spec):
    return (isinstance(spec, dict) and set(spec) == {"id","version","threshold","checks"}
            and valid_set([spec["id"]]) and isinstance(spec["version"], str)
            and re.fullmatch(r"v[1-9][0-9]*", spec["version"])
            and valid_score(spec["threshold"]) and bool(spec["checks"])
            and valid_set(spec["checks"]))


def observe(reference, candidate, observation):
    if not (valid_definition(reference) and valid_definition(candidate)
            and isinstance(observation, dict) and set(observation) == {"score","passed"}
            and valid_score(observation["score"]) and valid_set(observation["passed"])):
        return {"shadow":"HOLD","reason":"invalid input"}

    def score(spec):
        return (observation["score"] >= spec["threshold"]
                and set(spec["checks"]).issubset(observation["passed"]))

    drift = [k for k in reference if reference[k] != candidate[k]]
    return {"shadow":"HOLD" if drift else "MATCH", "drift":drift,
            "weakened":candidate["threshold"] < reference["threshold"]
                       or not set(reference["checks"]).issubset(candidate["checks"]),
            "reference_pass":score(reference), "candidate_pass":score(candidate)}
