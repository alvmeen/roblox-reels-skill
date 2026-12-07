"""Measure a Linux render command and its Chromium and encoder descendants."""

import argparse
import json
import os
from pathlib import Path
import resource
import subprocess
import time


def sample_tree(root):
    processes = {}
    children = {}
    for stat in Path("/proc").glob("[0-9]*/stat"):
        try:
            fields = stat.read_text().rsplit(")", 1)[1].split()
        except (FileNotFoundError, ProcessLookupError, PermissionError):
            continue
        pid = int(stat.parent.name)
        parent = int(fields[1])
        processes[pid] = (int(fields[19]), int(fields[11]) + int(fields[12]), int(fields[21]))
        children.setdefault(parent, []).append(pid)

    pending = [root]
    while pending:
        pid = pending.pop()
        if pid in processes:
            started, cpu_ticks, rss_pages = processes[pid]
            yield (pid, started), cpu_ticks, rss_pages
        pending.extend(children.get(pid, []))


def measure(command, log):
    cpu_by_process = {}
    peak_rss = 0
    samples = 0
    started = time.monotonic()
    process = subprocess.Popen(command, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
    while process.poll() is None:
        rss = 0
        for identity, cpu_ticks, rss_pages in sample_tree(process.pid):
            cpu_by_process[identity] = cpu_ticks
            rss += rss_pages
        samples += 1
        peak_rss = max(peak_rss, rss)
        time.sleep(0.5)

    wall_seconds = time.monotonic() - started
    usage = resource.getrusage(resource.RUSAGE_CHILDREN)
    sampled_cpu = sum(cpu_by_process.values()) / os.sysconf("SC_CLK_TCK")
    reaped_cpu = usage.ru_utime + usage.ru_stime
    return {
        "exit_code": process.returncode,
        "wall_seconds": round(wall_seconds, 2),
        "sampled_process_tree_cpu_seconds": round(sampled_cpu, 2),
        "reaped_child_cpu_seconds": round(reaped_cpu, 2),
        "average_sampled_cpu_percent_of_one_core": round(100 * sampled_cpu / wall_seconds, 1),
        "peak_sampled_process_tree_rss_mib": round(peak_rss * os.sysconf("SC_PAGE_SIZE") / 1024**2, 1),
        "samples": samples,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("metrics", type=Path)
    parser.add_argument("log", type=Path)
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    command = args.command[1:] if args.command[:1] == ["--"] else args.command
    if not command:
        parser.error("a render command is required")
    with args.log.open("w", encoding="utf-8") as log:
        metrics = measure(command, log)
    args.metrics.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metrics, indent=2))
    return metrics["exit_code"]


if __name__ == "__main__":
    raise SystemExit(main())
