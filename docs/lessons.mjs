const upstream = 'https://github.com/chrxh/alien/blob/dfd3ba5873cb51f768464275844d377e7edc4485/resources/docs/'
const link = (page, text) => '<a href="' + upstream + page + '">' + text + '</a>'

export const shapes = [
  ['Segment', 'Segment', 8, -180, 'A straight chain. The first and last node can bend the joints.'],
  ['Triangle', 'Triangle', 16, -150, 'A filled triangular pattern that adds cells along successive edges. Try 6 or 10 nodes.'],
  ['Rectangle', 'Rectangle', 16, -90, 'A square pattern that fills in layers from a corner. Try 4, 9, 16 or 25 nodes.'],
  ['Hexagon', 'Hexagon', 19, -120, 'A filled hexagon with layers that close at 7, 19 and 37 nodes. Its center shifts as the shape grows.'],
  ['Tube', 'Tube', 16, -120, 'A three-cell-wide band. Watch the construction order weave across the width.'],
  ['LargeLolli', 'Large Lolli', 25, -120, 'The first 19 cells form a hexagonal head. Further cells extend the tail.'],
  ['SmallLolli', 'Small Lolli', 13, -120, 'The first seven cells form a compact head. Further cells extend the tail.'],
  ['Zigzag', 'Zigzag', 20, -120, 'The chain changes direction every four nodes, with a small triangle at each bend.'],
]

export const cells = {
  base: ['Base', '·', '#a8b1b9', 'Structure', 'A plain cell with the standard neural network. Try it as the chassis of a creature.'],
  depot: ['Depot', 'St', '#9887ef', 'Energy', 'Moves energy between its usable energy and storage. Its mode determines how it stores and releases energy.'],
  sensor: ['Sensor', 'S', '#59a4fc', 'Signals', 'Looks for objects matching a mode and its filters. On a match it writes found, direction, size and distance to channels #0–#3.'],
  generator: ['Generator', 'P', '#c58af9', 'Signals', 'Produces a periodic signal on channel #0. Vary the period to drive a slower or faster rhythm.'],
  attacker: ['Attacker', 'B', '#ed7c6b', 'Feeding', 'Takes energy by biting eligible targets. Its mode controls whether it goes after creatures or free cells.'],
  injector: ['Injector', 'I', '#e87baa', 'Interaction', 'Transfers its genome to eligible nearby cells. Genome resistance can prevent takeover.'],
  muscle: ['Muscle', 'M', '#e7a024', 'Movement', 'Moves a cell or deforms its connections, depending on mode. Direct movement uses strength on #0 and direction on #1.'],
  defender: ['Defender', 'A', '#a8b0bd', 'Interaction', 'Protects against attackers or injectors, depending on mode.'],
  reconnector: ['Reconnector', 'G', '#8bc288', 'Interaction', 'Makes or breaks bonds in response to signals and target filters.'],
  detonator: ['Detonator', 'X', '#ff896b', 'Interaction', 'Triggers an explosion after a configurable countdown.'],
  digestor: ['Digestor', 'D', '#5fc482', 'Feeding', 'Converts raw energy from particle absorption or bites into usable energy. Raw energy can flow in from directly connected cells.'],
  memory: ['Memory', 'Me', '#aa9af7', 'Signals', 'Records, replays or integrates signals, depending on mode. This cell type adds modes beyond the memory outputs every cell has.'],
  communicator: ['Communicator', 'T', '#67c9e8', 'Signals', 'Sends or receives signals between nearby cells without a physical bond.'],
  void: ['Void', 'E', '#838a94', 'Structure', 'Dissolves after construction and leaves a gap. Keep it away from gene ends and use a solid path back to the last node.'],
}

export const lessons = [
  ['feeding', 'Feeding & digestion', 'Follow <em>the food.</em>', 'Track how creatures turn particles and bites into energy they can use to stay alive, move and build.', [
    ['Grazers and hunters', 'Plant-like creatures can live on particles. A Stone Pond grazer can get food by biting plant-like creatures, while a hunter bites animals. In Creature mode, an attacker needs a current sensor tag and a nearby eligible target. Filters, range and the food chain color matrix shape who eats whom. ' + link('cell-types.md#attacker', 'Attacker reference')],
    ['Energy returns to the world', 'Cells can share usable energy across bonds. Movement, attack costs, radiation and death release energy. It can return to the external pool through backflow or appear as particles, including at radiation sources. The demo uses fixed transfers and leaves out action costs. ' + link('energy.md', 'Energy reference')],
  ]],
  ['construction', 'Growth & reproduction', 'Build the <em>next cell.</em>', 'Spend a constructor’s reserve and usable surplus on a new body. Change the funding source and see what happens when fuel runs short.', [
    ['Growing a limb or a new creature', 'A constructor builds one node per successful trigger. It inserts each new cell between itself and the previous one. Node 0 ends up farthest away. The cells activate when that copy is complete. Building a limb without Separation keeps it attached. Building Gene 0 with Separation releases an offspring.'],
    ['From food to offspring', 'A digestor turns collected raw energy into usable energy. A connected cell can share usable surplus with a constructor. The demo uses the default 100 energy per cell. When enabled, its pool covers any shortfall. ALIEN also applies per-color inflow limits and thresholds. ' + link('genomes.md#how-construction-works', 'Construction reference')],
  ]],
  ['evolution', 'Evolution', 'Watch a <em>population change.</em>', 'Start with identical replicators. Let inherited variants compete for food, then change where the food is.', [
    ['When a genome changes', 'In ALIEN, a creature can mutate its genome when it starts building its first offspring. It then uses that genome for later offspring. A seed placed from the editor passes on its original genome. Mutations can change wiring, cell properties, construction settings, and gene or node structure.'],
    ['Why one body spreads', 'The compact grazer is cheaper to build. The mobile forager can collect more in scattered food. In the demo, their population shares change through paid births and deaths. In ALIEN, open Browser › Simulations › Featured › Evolution/Presets to run a world where physics, feeding and cell networks determine the outcome. ' + link('evolution.md', 'Native experiment guide')],
  ]],
  ['observe', 'Read the pond', 'See what is <em>happening.</em>', 'Switch between the signals and counts you can inspect when creatures spread, stop building or change what they eat.', [
    ['Read the world and the genome together', 'Statistics gives you population and energy trends. The genome shows what a creature could do. Inspect a live cell to see what it is doing, such as sensing, spending energy or successfully constructing.'],
    ['Try two branches of the same experiment', 'Save a world and compare runs under one change, such as moving a radiation source or restricting a prey color. Record the same time-step checkpoints and compare energy, births and lineage shares. ' + link('evolution.md#watching-evolution', 'Statistics and lineages')],
  ]],
  ['shapes', 'Shape generators', 'Build a <em>body plan.</em>', 'Explore how ALIEN’s eight shape generators arrange cells, one node at a time.', [
    ['Read a genome', 'The genome contains genes. Gene 0 is the root body. Each gene has an ordered list of nodes, and each node defines one cell. The shape generator supplies its geometry and structural bonds.'],
    ['Try it in ALIEN', 'Open Editor › Genome editor (Alt+W), select Gene 0, and add nine nodes in total. Choose Rectangle, then step through Phenotype. ' + link('genomes.md#shapes', 'Shape reference')],
  ]],
  ['cells', 'Cell types', 'Give cells <em>a job.</em>', 'Explore every cell type and assign functions to a small body. A constructor can be added to any non-void cell.', [
    ['Type and color', 'Type determines how the cell acts. Customization color can change how world parameters affect it, such as which creatures it can target. The lab diagrams use color to show cell type.'],
    ['Homogeneous cell type', 'Enable this gene setting to use the first node’s type and type-specific settings for every cell. Constructor, neural network and color settings still belong to individual nodes. ' + link('cell-types.md', 'Cell type reference')],
  ]],
  ['signals', 'Signals & movement', 'Send a <em>signal.</em>', 'Aim a sensor, change its output and watch a chain of muscles receive the signal one cycle at a time.', [
    ['What a network sees', 'A cell combines its neighbors’ eight signal channels with connection weights. Its network also sees four local memory values, energy, recent attack, age and speed. It calculates eight outgoing channels and four memory outputs.'],
    ['Change one weight', 'Set relay weight to zero and tick a few times. With the default identity network, a chain relays from its last node toward node 0. In the native editor, inspect the detailed preview to see the actual signals. ' + link('neural-networks.md', 'Neural network reference')],
  ]],
  ['library', 'Genome library', 'Read real <em>genomes.</em>', 'Compare Stone Pond creatures using their ordered cells, constructor references and raw genome properties.', [
    ['Look for a pattern', 'Find the last sensor and the muscle that turns its output into motion. Look for the constructor on the first cell. Compare color masks, cell types and muscle count between variants.'],
    ['Bring your own', 'Pick a JSON genome from an ALIEN MCP export or a plain JSON object with a genes array. The file stays in this browser. Use ALIEN itself to open native .genome saves. ' + link('genomes.md#the-genome-editor', 'Genome editor reference')],
  ]],
  ['build', 'Your first creature', 'Build it <em>in ALIEN.</em>', 'Use the native editor to make a six-cell swimmer, give it food, and let it reproduce.', [
    ['If it drifts', 'Check that the last node is a Sensor in Detect energy mode with Auto trigger enabled. Check the muscle mode and first-connection weights. Add a visible patch of energy particles within range.'],
    ['If offspring stall', 'Check that Construction targets Gene 0, Separation is on, an auto trigger or signal is present, and energy remains available. Preview and place a fresh seed after edits. ' + link('first-creature.md', 'Full upstream walkthrough')],
  ]],
]
