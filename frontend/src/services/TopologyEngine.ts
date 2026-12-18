import type { ParkingLot } from '../types';

export interface TopologyNode {
  id: string;
  x: number;
  y: number;
  type: 'ENTRANCE' | 'LANE' | 'INTERSECTION' | 'SLOT_ENTRY';
}

export interface TopologyEdge {
  from: string;
  to: string;
  weight: number;
}

export interface SlotGeometry {
  id: string;
  number: string;
  x: number;
  y: number;
  width: number;
  height: number;
  orientation: 'VERTICAL' | 'HORIZONTAL'; // How the slot is drawn
  entryNodeId: string;
}

export interface NavigationTopology {
  nodes: Record<string, TopologyNode>;
  edges: TopologyEdge[];
  slots: SlotGeometry[];
  width: number;
  height: number;
  lanes: { x: number, y: number, width: number, height: number, type: 'VERTICAL' | 'HORIZONTAL' }[];
}

export class TopologyEngine {
  
  static generateTopology(lot: ParkingLot): NavigationTopology {
    // Generate a generic parking lot layout based on totalSlots.
    // Layout: A main vertical spine on the left (x=150) or middle (x=500), 
    // and horizontal aisles branching off it.
    
    const slots = lot.slots;
    const totalSlots = slots.length;
    
    // We will assume 14 slots per aisle (7 top, 7 bottom).
    const SLOTS_PER_ROW = 14; 
    const numRows = Math.ceil(totalSlots / SLOTS_PER_ROW);
    
    const CANVAS_WIDTH = 1000;
    const CANVAS_HEIGHT = Math.max(600, 150 + numRows * 120);
    
    const SPINE_X = 200;
    
    const topology: NavigationTopology = {
      nodes: {},
      edges: [],
      slots: [],
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      lanes: []
    };
    
    // Entrance Node
    topology.nodes['entrance'] = { id: 'entrance', x: SPINE_X, y: CANVAS_HEIGHT - 50, type: 'ENTRANCE' };
    
    // Main vertical spine lane (visual)
    topology.lanes.push({
      x: SPINE_X - 30, y: 50, width: 60, height: CANVAS_HEIGHT - 100, type: 'VERTICAL'
    });
    
    // Create the spine intersections
    let previousSpineNode = 'entrance';
    
    let slotIndex = 0;
    
    for (let r = 0; r < numRows; r++) {
      const aisleY = CANVAS_HEIGHT - 150 - (r * 120);
      const intersectionId = `intersect_r${r}`;
      
      // Node for intersection
      topology.nodes[intersectionId] = { id: intersectionId, x: SPINE_X, y: aisleY, type: 'INTERSECTION' };
      
      // Edge from previous spine node to this intersection
      topology.edges.push({
        from: previousSpineNode,
        to: intersectionId,
        weight: Math.abs(topology.nodes[previousSpineNode].y - aisleY)
      });
      // Bidirectional
      topology.edges.push({
        from: intersectionId,
        to: previousSpineNode,
        weight: Math.abs(topology.nodes[previousSpineNode].y - aisleY)
      });
      
      previousSpineNode = intersectionId;
      
      // Visual lane for this aisle
      topology.lanes.push({
        x: SPINE_X, y: aisleY - 30, width: 700, height: 60, type: 'HORIZONTAL'
      });
      
      // End of aisle node
      const aisleEndId = `aisle_end_r${r}`;
      topology.nodes[aisleEndId] = { id: aisleEndId, x: SPINE_X + 680, y: aisleY, type: 'INTERSECTION' };
      topology.edges.push({ from: intersectionId, to: aisleEndId, weight: 680 });
      topology.edges.push({ from: aisleEndId, to: intersectionId, weight: 680 });
      
      // Slots in this aisle
      let prevLaneNode = intersectionId;
      const slotsInThisRow = Math.min(SLOTS_PER_ROW, totalSlots - slotIndex);
      
      for (let s = 0; s < slotsInThisRow; s++) {
        const slot = slots[slotIndex];
        const isTop = s % 2 === 0;
        const pairIndex = Math.floor(s / 2);
        
        const slotX = SPINE_X + 80 + (pairIndex * 70); // 70px per slot pair
        
        // Node in the lane right in front of the slot
        const entryNodeId = `${slot.id}_entry`;
        if (!topology.nodes[entryNodeId]) {
          topology.nodes[entryNodeId] = { id: entryNodeId, x: slotX, y: aisleY, type: 'SLOT_ENTRY' };
          
          // Connect to previous lane node
          topology.edges.push({
            from: prevLaneNode,
            to: entryNodeId,
            weight: Math.abs(topology.nodes[prevLaneNode].x - slotX)
          });
          topology.edges.push({
            from: entryNodeId,
            to: prevLaneNode,
            weight: Math.abs(topology.nodes[prevLaneNode].x - slotX)
          });
          
          prevLaneNode = entryNodeId;
        }
        
        // Connect the last slot entry to the aisle end
        if (s === slotsInThisRow - 1) {
           topology.edges.push({ from: prevLaneNode, to: aisleEndId, weight: Math.abs(topology.nodes[prevLaneNode].x - (SPINE_X + 680)) });
           topology.edges.push({ from: aisleEndId, to: prevLaneNode, weight: Math.abs(topology.nodes[prevLaneNode].x - (SPINE_X + 680)) });
        }
        
        // Geometry for visual rendering
        topology.slots.push({
          id: slot.id,
          number: slot.number,
          x: slotX - 25, // center it
          y: isTop ? aisleY - 90 : aisleY + 30, // 60px height slot
          width: 50,
          height: 60,
          orientation: 'VERTICAL',
          entryNodeId
        });
        
        slotIndex++;
      }
    }
    
    return topology;
  }
  
  // A* Routing Implementation
  static calculateRoute(topology: NavigationTopology, startId: string, endId: string): string[] {
    const nodes = topology.nodes;
    const edges = topology.edges;
    
    if (!nodes[startId] || !nodes[endId]) return [];

    const openSet = new Set([startId]);
    const closedSet = new Set<string>();
    const cameFrom = new Map<string, string>();
    const gScore = new Map<string, number>();
    const fScore = new Map<string, number>();

    for (const key in nodes) {
      gScore.set(key, Infinity);
      fScore.set(key, Infinity);
    }
    
    gScore.set(startId, 0);
    fScore.set(startId, this.heuristic(nodes[startId], nodes[endId]));

    while (openSet.size > 0) {
      // Find node with lowest fScore
      let current = Array.from(openSet).reduce((a, b) => (fScore.get(a)! < fScore.get(b)! ? a : b));

      if (current === endId) {
        return this.reconstructPath(cameFrom, current);
      }

      openSet.delete(current);
      closedSet.add(current);

      const neighbors = edges.filter(e => e.from === current);

      for (const neighborEdge of neighbors) {
        const neighborId = neighborEdge.to;
        
        if (closedSet.has(neighborId)) continue;

        const tentativeGScore = gScore.get(current)! + neighborEdge.weight;

        if (!openSet.has(neighborId)) {
          openSet.add(neighborId);
        } else if (tentativeGScore >= gScore.get(neighborId)!) {
          continue;
        }

        cameFrom.set(neighborId, current);
        gScore.set(neighborId, tentativeGScore);
        fScore.set(neighborId, tentativeGScore + this.heuristic(nodes[neighborId], nodes[endId]));
      }
    }

    return []; // No path found
  }

  private static heuristic(a: TopologyNode, b: TopologyNode) {
    return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
  }

  private static reconstructPath(cameFrom: Map<string, string>, current: string): string[] {
    const path = [current];
    while (cameFrom.has(current)) {
      current = cameFrom.get(current)!;
      path.unshift(current);
    }
    return path;
  }
  
  static generateInstructions(topology: NavigationTopology, path: string[]): { text: string, distance: number }[] {
    const instructions = [];
    let currentDist = 0;
    
    for (let i = 0; i < path.length - 1; i++) {
      const p1 = topology.nodes[path[i]];
      const p2 = topology.nodes[path[i+1]];
      const dist = Math.round(this.heuristic(p1, p2) / 10); // scale down for realistic meters
      
      if (p2.type === 'INTERSECTION') {
         if (p2.x !== p1.x && p2.y === p1.y) instructions.push({ text: 'Turn into the aisle', distance: dist });
         else instructions.push({ text: 'Continue straight', distance: dist });
      } else if (p2.type === 'SLOT_ENTRY') {
         instructions.push({ text: 'Proceed towards your slot', distance: dist });
      }
      currentDist += dist;
    }
    
    instructions.push({ text: 'Park in the highlighted slot', distance: 0 });
    
    // Deduplicate
    const finalInstructions = [];
    for (const inst of instructions) {
       if (finalInstructions.length > 0 && finalInstructions[finalInstructions.length - 1].text === inst.text) {
          finalInstructions[finalInstructions.length - 1].distance += inst.distance;
       } else {
          finalInstructions.push(inst);
       }
    }
    
    return finalInstructions;
  }
}
