/**
 * Side-by-side lanes for items that overlap in time (calendar events in one day column).
 * Items that touch (`a.end === b.start`) do not overlap. Each cluster of overlapping items gets as many
 * lanes as it needs at its busiest moment; every item in the cluster shares that lane count, so their widths
 * line up. Pure — used by the week schedule module and the calendar layout.
 */
export interface LaneItem {
  id: string;
  start: number;
  end: number;
}

export interface LanePlace {
  /** 0-based lane from the left */
  lane: number;
  /** lanes in this item's cluster */
  lanes: number;
}

export function layoutLanes(items: readonly LaneItem[]): Map<string, LanePlace> {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  const placed = new Map<string, LanePlace>();
  let cluster: LaneItem[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -Infinity;
  const flush = () => {
    for (const item of cluster) placed.get(item.id)!.lanes = laneEnds.length;
    cluster = [];
    laneEnds = [];
  };
  for (const item of sorted) {
    if (item.start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= item.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.end);
    } else laneEnds[lane] = item.end;
    placed.set(item.id, { lane, lanes: 1 });
    cluster.push(item);
    clusterEnd = Math.max(clusterEnd, item.end);
  }
  flush();
  return placed;
}
