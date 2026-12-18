export type NodeType = 'ENTRANCE' | 'LANE' | 'INTERSECTION' | 'SLOT' | 'TURN';

export interface NavNode {
  id: string;
  x: number;
  y: number;
  type: NodeType;
  label?: string;
  slotId?: string; // If this node is the entry point to a slot
}

export interface NavEdge {
  from: string;
  to: string;
  distance: number;
}

// Parul University (vad_1) high-fidelity topology
// SVG Viewbox will be roughly 0 0 1000 600

export const PARUL_NODES: Record<string, NavNode> = {
  'entrance': { id: 'entrance', x: 500, y: 550, type: 'ENTRANCE', label: 'Main Entrance' },
  'int_main_1': { id: 'int_main_1', x: 500, y: 450, type: 'INTERSECTION' },
  'int_main_2': { id: 'int_main_2', x: 500, y: 250, type: 'INTERSECTION' },
  'int_main_3': { id: 'int_main_3', x: 500, y: 100, type: 'INTERSECTION' },
  
  // Lane A (Left side, bottom horizontal)
  'lane_a_start': { id: 'lane_a_start', x: 100, y: 450, type: 'TURN' },
  // Lane B (Right side, bottom horizontal)
  'lane_b_start': { id: 'lane_b_start', x: 900, y: 450, type: 'TURN' },
  // Lane C (Left side, middle horizontal)
  'lane_c_start': { id: 'lane_c_start', x: 100, y: 250, type: 'TURN' },
  // Lane D (Right side, middle horizontal)
  'lane_d_start': { id: 'lane_d_start', x: 900, y: 250, type: 'TURN' },
};

// Procedurally generate slot nodes for Parul (A-1 to A-120)
// We'll organize them into blocks along the horizontal lanes.
const addSlotNode = (slotNum: string, x: number, y: number, connectedNodeId: string, edgeList: NavEdge[]) => {
  const nodeId = `slot_${slotNum}_entry`;
  PARUL_NODES[nodeId] = { id: nodeId, x, y, type: 'SLOT', slotId: `slot_${slotNum}` };
  
  // Distance from lane node to slot entry is nominal
  edgeList.push({ from: connectedNodeId, to: nodeId, distance: 5 });
  edgeList.push({ from: nodeId, to: connectedNodeId, distance: 5 });
};

export const PARUL_EDGES: NavEdge[] = [
  { from: 'entrance', to: 'int_main_1', distance: 100 },
  { from: 'int_main_1', to: 'entrance', distance: 100 },
  
  { from: 'int_main_1', to: 'int_main_2', distance: 200 },
  { from: 'int_main_2', to: 'int_main_1', distance: 200 },
  
  { from: 'int_main_2', to: 'int_main_3', distance: 150 },
  { from: 'int_main_3', to: 'int_main_2', distance: 150 },
  
  // Left bottom lane
  { from: 'int_main_1', to: 'lane_a_start', distance: 400 },
  { from: 'lane_a_start', to: 'int_main_1', distance: 400 },
  
  // Right bottom lane
  { from: 'int_main_1', to: 'lane_b_start', distance: 400 },
  { from: 'lane_b_start', to: 'int_main_1', distance: 400 },
  
  // Left middle lane
  { from: 'int_main_2', to: 'lane_c_start', distance: 400 },
  { from: 'lane_c_start', to: 'int_main_2', distance: 400 },
  
  // Right middle lane
  { from: 'int_main_2', to: 'lane_d_start', distance: 400 },
  { from: 'lane_d_start', to: 'int_main_2', distance: 400 },
];

// Generate Slots along Lane A (Left bottom, y=450)
// A-1 to A-20 (Top side of lane A, y=400)
for(let i=1; i<=20; i++) {
  const x = 500 - (i * 18);
  const laneNodeId = `lane_a_node_${i}`;
  PARUL_NODES[laneNodeId] = { id: laneNodeId, x, y: 450, type: 'LANE' };
  
  if (i === 1) {
    PARUL_EDGES.push({ from: 'int_main_1', to: laneNodeId, distance: 18 });
    PARUL_EDGES.push({ from: laneNodeId, to: 'int_main_1', distance: 18 });
  } else {
    PARUL_EDGES.push({ from: `lane_a_node_${i-1}`, to: laneNodeId, distance: 18 });
    PARUL_EDGES.push({ from: laneNodeId, to: `lane_a_node_${i-1}`, distance: 18 });
  }
  addSlotNode(i.toString(), x, 400, laneNodeId, PARUL_EDGES);
}

// Generate Slots along Lane B (Right bottom, y=450)
// A-21 to A-40 (Top side of lane B, y=400)
for(let i=1; i<=20; i++) {
  const x = 500 + (i * 18);
  const laneNodeId = `lane_b_node_${i}`;
  PARUL_NODES[laneNodeId] = { id: laneNodeId, x, y: 450, type: 'LANE' };
  
  if (i === 1) {
    PARUL_EDGES.push({ from: 'int_main_1', to: laneNodeId, distance: 18 });
    PARUL_EDGES.push({ from: laneNodeId, to: 'int_main_1', distance: 18 });
  } else {
    PARUL_EDGES.push({ from: `lane_b_node_${i-1}`, to: laneNodeId, distance: 18 });
    PARUL_EDGES.push({ from: laneNodeId, to: `lane_b_node_${i-1}`, distance: 18 });
  }
  addSlotNode((20 + i).toString(), x, 400, laneNodeId, PARUL_EDGES);
}

// Generate Slots along Lane C (Left middle, y=250)
// A-41 to A-60 (Top side of lane C, y=200)
// A-61 to A-80 (Bottom side of lane C, y=300)
for(let i=1; i<=20; i++) {
  const x = 500 - (i * 18);
  const laneNodeId = `lane_c_node_${i}`;
  PARUL_NODES[laneNodeId] = { id: laneNodeId, x, y: 250, type: 'LANE' };
  
  if (i === 1) {
    PARUL_EDGES.push({ from: 'int_main_2', to: laneNodeId, distance: 18 });
    PARUL_EDGES.push({ from: laneNodeId, to: 'int_main_2', distance: 18 });
  } else {
    PARUL_EDGES.push({ from: `lane_c_node_${i-1}`, to: laneNodeId, distance: 18 });
    PARUL_EDGES.push({ from: laneNodeId, to: `lane_c_node_${i-1}`, distance: 18 });
  }
  addSlotNode((40 + i).toString(), x, 200, laneNodeId, PARUL_EDGES);
  addSlotNode((60 + i).toString(), x, 300, laneNodeId, PARUL_EDGES);
}

// Generate Slots along Lane D (Right middle, y=250)
// A-81 to A-100 (Top side of lane D, y=200)
// A-101 to A-120 (Bottom side of lane D, y=300)
for(let i=1; i<=20; i++) {
  const x = 500 + (i * 18);
  const laneNodeId = `lane_d_node_${i}`;
  PARUL_NODES[laneNodeId] = { id: laneNodeId, x, y: 250, type: 'LANE' };
  
  if (i === 1) {
    PARUL_EDGES.push({ from: 'int_main_2', to: laneNodeId, distance: 18 });
    PARUL_EDGES.push({ from: laneNodeId, to: 'int_main_2', distance: 18 });
  } else {
    PARUL_EDGES.push({ from: `lane_d_node_${i-1}`, to: laneNodeId, distance: 18 });
    PARUL_EDGES.push({ from: laneNodeId, to: `lane_d_node_${i-1}`, distance: 18 });
  }
  addSlotNode((80 + i).toString(), x, 200, laneNodeId, PARUL_EDGES);
  addSlotNode((100 + i).toString(), x, 300, laneNodeId, PARUL_EDGES);
}

export class NavigationRouter {
  nodes: Record<string, NavNode>;
  edges: NavEdge[];

  constructor(nodes: Record<string, NavNode>, edges: NavEdge[]) {
    this.nodes = nodes;
    this.edges = edges;
  }

  // Dijkstra's Algorithm
  public calculateRoute(startId: string, endId: string): string[] {
    const distances: Record<string, number> = {};
    const previous: Record<string, string | null> = {};
    const unvisited = new Set<string>();

    for (const id in this.nodes) {
      distances[id] = Infinity;
      previous[id] = null;
      unvisited.add(id);
    }
    distances[startId] = 0;

    while (unvisited.size > 0) {
      let current = null;
      let minDistance = Infinity;

      for (const id of Array.from(unvisited)) {
        if (distances[id] < minDistance) {
          minDistance = distances[id];
          current = id;
        }
      }

      if (current === null || current === endId) {
        break;
      }

      unvisited.delete(current);

      const neighbors = this.edges.filter(e => e.from === current);
      for (const edge of neighbors) {
        const alt = distances[current] + edge.distance;
        if (alt < distances[edge.to]) {
          distances[edge.to] = alt;
          previous[edge.to] = current;
        }
      }
    }

    const path: string[] = [];
    let curr: string | null = endId;
    
    // If no path, return empty
    if (distances[endId] === Infinity) return [];

    while (curr !== null) {
      path.unshift(curr);
      curr = previous[curr];
    }

    return path;
  }

  public generateInstructions(path: string[]): { text: string, distance: number, keyNode: string }[] {
    const instructions = [];
    let currentDistance = 0;
    
    if (path.length === 0) return [];

    instructions.push({ text: "Enter facility and proceed straight.", distance: 0, keyNode: path[0] });

    for (let i = 0; i < path.length - 1; i++) {
      const from = this.nodes[path[i]];
      const to = this.nodes[path[i+1]];
      const edge = this.edges.find(e => e.from === from.id && e.to === to.id);
      
      if (edge) {
        currentDistance += edge.distance;
      }

      if (to.type === 'INTERSECTION' || to.type === 'TURN') {
        const nextNode = i < path.length - 2 ? this.nodes[path[i+2]] : null;
        if (nextNode) {
          let turnDirection = "straight";
          if (nextNode.x < to.x) turnDirection = "left";
          if (nextNode.x > to.x) turnDirection = "right";
          
          if (turnDirection !== "straight") {
            instructions.push({ text: `Continue for ${currentDistance}m.`, distance: currentDistance, keyNode: from.id });
            instructions.push({ text: `Turn ${turnDirection}.`, distance: 0, keyNode: to.id });
            currentDistance = 0;
          }
        }
      }

      if (to.type === 'SLOT') {
        instructions.push({ text: `Your parking slot ${to.slotId?.replace('slot_', 'A-')} is on your side.`, distance: currentDistance, keyNode: to.id });
        instructions.push({ text: `YOU HAVE ARRIVED.`, distance: 0, keyNode: to.id });
      }
    }

    return instructions;
  }
}
