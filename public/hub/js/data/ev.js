/* EV charging slot allocation. Beginner-first rewrite. Facts verified against
   src/Ev-charge-allocation-system (Go) on 2026-12-11. */
window.PROJECTS = window.PROJECTS || {};
window.PROJECTS.ev = {
  id: "ev",
  order: 1,
  priority: true,
  title: "Distributed EV Charging Slot Booking",
  short: "EV charging (distributed)",
  tagline: "Several computers share the job of booking electric-car charging slots. They never give one slot to two cars, and they keep working when one computer breaks.",
  repo: "https://github.com/Rithvikmukka/Ev-charge-allocation-system",
  local: "src/Ev-charge-allocation-system",
  stack: ["Go (programming language)", "HTTP between computers", "Hash ring (SHA-256)", "Automated tests (Go httptest)", "PowerShell demo scripts"],
  team: "Built alone: all 11 commits are yours (3–12 March 2026). It was also your Distributed Systems case study (team 11).",
  foundations: ["program-server", "client-request", "distributed", "concurrency"],

  intro: {
    story: [
      "Imagine an app where electric-car drivers book a charging slot, for example 'Station A, slot 1'. Two things must never happen. Two drivers must never get the same slot. And the app must not stop working just because one computer behind it crashed.",
      "If one computer did all the bookings, the first rule would be easy: it handles requests one at a time. But if that computer died, nobody could book anything. So this project uses a group of computers instead (3 by default, more can join). Each computer runs exactly the same program. Together they behave like one reliable booking system.",
      "The project answers four questions. Where should each slot's information live? How do the computers agree on who booked what? How do they notice a computer has died? And how does a computer that comes back catch up on what it missed?"
    ],
    analogy: {
      title: "The analogy: a chain of ticket counters",
      text: "Picture three ticket counters selling seats for the same show. Each seat's paperwork is kept by three counters, so losing one counter loses nothing. To stop two counters selling the same seat, each seat has one 'owner' counter. If you ask a different counter, they phone the owner, who checks and stamps the booking, then tells the other two. A sale only counts once at least two counters have written it down. Counters ring each other every 2 seconds, and if one goes quiet for 5 seconds, the others assume it has closed."
    },
    why: "Any system where many people grab a limited thing at the same moment has this problem: seat booking, hotel rooms, flash sales, bank transfers. This project shows the basic tools used to solve it."
  },

  basics: [
    { t: "node", d: "One running copy of the program. Here, 3 nodes means the same program running 3 times, on 3 laptops or in 3 terminal windows.", ex: "Node 1 listens on port 5001, node 2 on 5002." },
    { t: "slot", d: "One charging spot at one station. The project has 9: stations A, B and C, each with slots 1 to 3. Each slot is FREE or BOOKED, plus who booked it and a version number.", ex: "StationA-Slot1 = BOOKED by EV101, version 3." },
    { t: "replica", d: "A copy of a slot's information kept on another node. Each slot is copied to 3 nodes, so one crash loses nothing.", ex: "StationA-Slot1 is stored on nodes 1, 2 and 3." },
    { t: "primary", d: "The one node in charge of changing a particular slot. Every booking for that slot goes through it, which is what stops double booking.", ex: "Node 1 is primary for StationA-Slot1, so node 2 forwards bookings for it to node 1." },
    { t: "hash ring", d: "A way to decide, with no central list, which nodes are responsible for which slot. Every name is turned into a number (a hash) and placed around a circle. A slot belongs to the first node you meet going clockwise.", ex: "Slot lands at 2 o'clock; the next node clockwise is at 4 o'clock, so that node is its primary." },
    { t: "hash", d: "A function that turns any text into a fixed-looking number. The same input always gives the same number, but similar inputs give very different numbers. This project uses SHA-256.", ex: "hash('key:StationA-Slot1') gives a large number between 0 and 2^64." },
    { t: "quorum", d: "The minimum number of nodes that must reply before an action counts. Here a write needs 2 of the 3 copies to confirm, and a read needs 2 of 3 answers.", ex: "Node 3 is down: nodes 1 and 2 still make 2, so bookings still work." },
    { t: "N, W, R", d: "N = how many copies (3). W = how many must confirm a write (2). R = how many must answer a read (2).", ex: "W + R = 4 is more than N = 3, so every read group overlaps every write group." },
    { t: "version", d: "A counter on each slot that goes up by one on every change. When copies disagree, the highest version is the newest.", ex: "Node 3 says v1, nodes 1 and 2 say v2: v2 wins." },
    { t: "read repair", d: "While answering a read, if a copy is found to be out of date, it gets updated right then.", ex: "Read finds node 3 at v1 and pushes v2 to it." },
    { t: "heartbeat", d: "A small 'I'm alive' message each node sends to the others every 2 seconds.", ex: "No heartbeat from node 3 for over 5 seconds, so node 3 is marked failed." },
    { t: "leader election", d: "A way for a group to pick one node as the leader without a human. This project uses the 'bully' method: the highest-numbered live node wins.", ex: "Node 3 dies; node 2 is now the highest alive, so it becomes leader." },
    { t: "crash recovery", d: "What a restarted node does to catch up. It asks the other copies for the latest version of each slot it is responsible for.", ex: "Node 3 restarts empty and copies v2 of StationA-Slot1 from node 1." },
    { t: "membership", d: "The list of nodes currently in the group. New nodes can join while the system runs.", ex: "Node 4 joins via node 1, node 1 tells everyone, and everyone recalculates the ring." },
    { t: "mutex", d: "A lock in Go. Only one piece of code can hold it at a time, which makes 'check then change' happen as one step.", ex: "The primary holds the lock while it checks FREE and writes BOOKED." },
    { t: "503", d: "The HTTP status meaning 'service unavailable': the request couldn't be done right now.", ex: "'write quorum not satisfied' returns 503." },
    { t: "409", d: "The HTTP status meaning 'conflict'. Here it means the slot is already booked.", ex: "The second of two simultaneous bookings gets 409." }
  ],

  problem: [
    "Two drivers open the app at the same second and both see StationA-Slot1 as free. Both tap 'Book'. Without care, both get a confirmation and one of them arrives to find the charger taken. That is called double booking. It is a timing problem: who checked first, and who wrote first.",
    "The easy fix, one computer handling every booking one at a time, creates a new problem. If that computer stops, the whole service stops. Engineers call that a single point of failure.",
    "So the real question is: can several equal computers share the work, survive one of them crashing, and still never double book? The project keeps the data tiny (9 slots) so the focus stays on how the computers cooperate."
  ],

  architecture: {
    caption: "Each 'node' box is the same program. A client can send a request to any node. Click a box to see what it does in plain words and where its code lives.",
    nodes: [
      { id: "client", label: "You (client)", x: 50, y: 8, kind: "external",
        detail: "Whoever wants to book: a terminal command (curl), a PowerShell demo script, or the small web dashboard on the dev branch. It can talk to any node. It asks to reserve a slot, release a slot, read a slot, or list the members.",
        files: ["demo-concurrent.ps1", "web/api.js (dev branch)"] },
      { id: "router", label: "Front door (HTTP)", x: 50, y: 30, kind: "core",
        detail: "Every node runs a small web server. Requests from clients arrive here. Bookings get passed on to the slot's primary. Reads get answered by asking the copies. Nodes also talk to each other through hidden addresses starting with /internal/.",
        files: ["internal/replication.go → httpHandler()"] },
      { id: "ring", label: "Who owns what (hash ring)", x: 15, y: 52, kind: "core",
        detail: "Turns each node's address and each slot's name into a number, and places them all on a circle. A slot's primary is the first node clockwise from it, and the next two nodes hold the other copies. Every node can work this out alone and get the same answer, with no central list needed.",
        files: ["internal/hashing.go"] },
      { id: "primary", label: "Booking desk (primary)", x: 50, y: 52, kind: "core",
        detail: "Runs only on the slot's primary. It (1) locks the slot, (2) checks it is FREE, (3) writes BOOKED with version + 1, (4) sends the new value to the other copies, (5) says success if at least 2 copies have it, otherwise 'failed'.",
        files: ["internal/replication.go → handlePrimaryReserve", "internal/storage.go → ReserveIfFree"] },
      { id: "store", label: "Slot notebook (memory)", x: 85, y: 52, kind: "core",
        detail: "Each node keeps its slots in memory, not on disk. That's fast, but a restarted node starts blank and must catch up from the others. An update is accepted only if its version is at least as new as what the node already has.",
        files: ["internal/storage.go", "internal/types.go"] },
      { id: "hb", label: "Are you alive? (heartbeats)", x: 15, y: 78, kind: "support",
        detail: "Every 2 seconds each node tells every other node 'I'm alive'. If a node hears nothing from someone for more than 5 seconds, it marks them failed. If the failed one was the leader, it starts an election.",
        files: ["internal/heartbeat.go"] },
      { id: "elect", label: "Pick a leader (bully)", x: 38, y: 78, kind: "support",
        detail: "A node asks every higher-numbered node 'are you there?'. If any answer, it waits for them to take over. If none answer, it declares itself leader and tells everyone.",
        files: ["internal/election.go"] },
      { id: "recover", label: "Catch up after restart", x: 62, y: 78, kind: "support",
        detail: "One second after starting, and after any change in members, a node asks the other copies for each slot it's responsible for and keeps the newest version it sees (if at least 2 answered).",
        files: ["internal/recovery.go"] },
      { id: "member", label: "Join the group", x: 85, y: 78, kind: "support",
        detail: "A new node contacts an existing one (the seed). The seed adds it to the member list and sends the new list to everyone. All nodes redraw the ring, and the newcomer copies the slots it now owns. Zero-config mode picks the node number from the last part of the computer's IP address and the port as 5000 + number.",
        files: ["internal/scaling.go", "cmd/main.go"] }
    ],
    edges: [["client","router"],["router","ring"],["router","primary"],["primary","store"],["primary","ring"],["hb","elect"],["member","recover"],["recover","store"]]
  },

  flows: [
    {
      id: "reserve",
      title: "A driver books a slot (request arrives at the 'wrong' node)",
      steps: [
        { t: "The request arrives", b: "The driver's app sends 'reserve StationA-Slot1 for EV101' to node 2. Any node is allowed to receive requests.", f: "replication.go → POST /reserve" },
        { t: "Node 2 works out who's in charge", b: "Using the hash ring, node 2 calculates that node 1 is the primary for this slot. It doesn't need to ask anyone. Every node does the same calculation and gets the same answer.", f: "hashing.go → PrimaryNode" },
        { t: "Node 2 forwards it", b: "Node 2 passes the request to node 1 and will relay whatever node 1 answers. If node 1 is down, the driver gets error 503. The system doesn't pick a new primary automatically.", f: "replication.go → forwardJSON" },
        { t: "Node 1 checks and books, as one locked step", b: "Node 1 takes the slot's lock, checks the slot is FREE, writes BOOKED for EV101 and raises the version from 0 to 1, then releases the lock. If another booking for the same slot arrived at that exact moment, it has to wait for the lock, then sees BOOKED and gets 409. This lock is what prevents double booking.", f: "storage.go → ReserveIfFree" },
        { t: "Node 1 tells the copies", b: "Node 1 sends 'StationA-Slot1 = BOOKED, EV101, v1' to the two other copy holders, one after the other, waiting up to 1.2 seconds each. A copy accepts it if v1 is at least as new as what it has.", f: "replication.go → fanoutApply" },
        { t: "Count the confirmations", b: "Node 1 counts itself plus every copy that confirmed. 2 or more means success (200). Fewer than 2 means error 503 'write quorum not satisfied'. Careful: node 1 has already written BOOKED, and that isn't undone.", f: "handlePrimaryReserve" }
      ]
    },
    {
      id: "read",
      title: "Someone checks a slot, and a stale copy gets fixed",
      steps: [
        { t: "Find the three copies", b: "The node that got the request calculates which 3 nodes hold copies of this slot.", f: "replicasForKey" },
        { t: "Ask all three", b: "It asks all three for their version of the slot. It needs only 2 answers, but asks everyone so it can spot outdated copies.", f: "readQuorum" },
        { t: "Pick the newest", b: "Among the answers, it keeps the one with the highest version number.", f: "readQuorum" },
        { t: "Fix the stragglers", b: "If any copy answered with an older version, it sends that copy the newest one. This is read repair.", f: "readQuorum (read-repair loop)" },
        { t: "Answer", b: "If fewer than 2 copies answered, error 503. Otherwise it returns the newest slot state.", f: "GET /slot handler" }
      ]
    },
    {
      id: "crash",
      title: "Node 3 crashes, misses a booking, and comes back",
      steps: [
        { t: "Node 3 stops", b: "Someone closes node 3's window, or the laptop dies. Its memory, including all its slot data, is gone." },
        { t: "The others notice", b: "Nodes 1 and 2 stop receiving node 3's heartbeat. After more than 5 seconds of silence, each marks node 3 as failed.", f: "heartbeat.go → failureDetector" },
        { t: "Bookings mostly continue", b: "For slots whose primary is node 1 or 2, the primary plus one other copy still makes 2 confirmations, so bookings work. For slots whose primary is node 3, bookings fail, because node 3 is still on the ring and nobody takes over.", f: "replication.go" },
        { t: "Node 3 restarts blank", b: "It comes back thinking every slot is FREE at version 0, which is wrong." },
        { t: "Node 3 catches up", b: "One second after starting, it asks the other copies about each slot it's responsible for, and adopts any newer version it finds.", f: "recovery.go → RecoverFromPeers" },
        { t: "Safety net", b: "If anything is still out of date, the next read of that slot repairs it." }
      ]
    }
  ],

  sim: "ev",

  concepts: [
    { id: "ch", title: "Hash ring: deciding who stores what, without a boss",
      say: "Nodes and slots are placed on the same circle by hashing their names. A slot belongs to the first node clockwise. When a node joins, only the slots just before it move.",
      body: "<p><b>The naive way</b> is 'slot number mod number of nodes'. That works until you add a fourth node. Then almost every slot's answer changes, and nearly all the data has to move.</p><p><b>The ring way</b>: picture a clock face with numbers from 0 to a huge maximum. Each node's address is hashed to a position on the clock, and so is each slot's name. A slot belongs to the first node clockwise from it. Add a node, and it only takes over the slots between it and the node before it. Everything else stays put.</p><p><b>In this project</b>, each node gets one position, computed with SHA-256. Bigger systems give each computer many positions (called <b>virtual nodes</b>) so the slices of the circle come out even. With only one position each, one node can end up owning a much bigger slice by bad luck.</p><p>Since there are 3 nodes and 3 copies of everything, every node actually stores every slot. The ring mainly decides which node is the <i>primary</i> for each slot.</p>",
      followups: ["What happens to slots when a node joins?", "What are virtual nodes and why use them?"] },
    { id: "quorum", title: "Quorums: why 2 out of 3 is the magic number",
      say: "3 copies of each slot. A booking must be confirmed by 2, and a read must hear from 2. Any 2 and any 2 out of 3 always share at least one node, so a read always touches someone who saw the latest booking.",
      body: "<p>Think of three notebooks. A booking is written in at least 2. A reader looks in at least 2. Whichever 2 you pick to read, at least one of them is a notebook that got the latest write, because there are only 3. The version number tells the reader which notebook is newest. This is the rule <b>W + R &gt; N</b> (2 + 2 &gt; 3).</p><p>Why not all 3? Then a single slow or dead node would block every booking. Why not 1? Then a booking could live on just one machine and vanish if it crashed. 2 of 3 survives one failure for both reading and writing.</p><p><b>Important nuance for interviews:</b> overlap alone doesn't make the system perfectly consistent. That also needs every node to agree on who the copies are, and failed writes to be cleaned up. This project doesn't fully guarantee either (see Honest limits).</p>",
      followups: ["Does W+R>N make it strongly consistent?", "What would W=1, R=3 change?"] },
    { id: "serial", title: "Why there's no double booking: one desk per slot",
      say: "Every booking for a slot goes to that slot's primary, and the primary checks-and-books inside a lock. Two simultaneous bookings become one success and one 'already booked'.",
      body: "<p>Double booking happens when two people both <i>check</i> before either <i>writes</i>. Collecting confirmations doesn't stop it, because two different nodes could each collect confirmations for different drivers.</p><p>The fix is to give every slot a single desk, its primary, and have that desk do 'is it free? then book it' while holding a lock (Go's <code>sync.Mutex</code>). Nobody else can sneak in between the check and the write.</p><p>A test proves it: it fires two bookings for the same slot at the same moment through two different nodes and checks that exactly one succeeds.</p><p>The weakness is that the desk is fixed by the ring. If it closes (crashes), nobody can book that slot. And if two nodes ever disagree about the member list, two desks could exist for one slot. Real systems hand out numbered 'terms' or leases, so an old desk's late stamps get rejected. That's called <b>fencing</b>.</p>",
      followups: ["What if two nodes think they're primary?", "What is a fencing token?"] },
    { id: "versions", title: "Version numbers and read repair",
      say: "Each slot has a counter that only its primary increases. The highest number is the newest, and reads push the newest value to any copy that's behind.",
      body: "<p>Because only one node, the primary, ever changes a slot, a simple counter is enough to order its changes. Bigger systems with many writers need fancier tools like vector clocks.</p><p>Copies accept an update if its version is <b>greater than or equal to</b> theirs. 'Equal' is fine while there's one primary, but would cause trouble if two primaries ever issued the same number with different contents.</p><p>Read repair is lazy: only slots that someone reads get fixed. Crash recovery fixes the rest when a node restarts. Big systems also run a background comparison (anti-entropy, often with Merkle trees).</p>",
      followups: ["Why not vector clocks?", "Read repair vs anti-entropy?"] },
    { id: "fd", title: "Noticing a crash: heartbeats",
      say: "Every node says 'I'm alive' to every other node every 2 seconds. More than 5 seconds of silence means 'failed'. It's a guess: a slow node looks the same as a dead one.",
      body: "<p>Over a network you can never be 100% sure another computer is dead. It might just be slow, or the message got delayed. So every failure detector is a trade-off. A short timeout notices crashes fast but sometimes wrongly accuses a slow node. A long timeout is accurate but slow to react.</p><p>Everyone pinging everyone costs a lot of messages as the group grows (n × n). Large systems use <b>gossip</b>, where each node tells a few others, who tell a few others.</p><p>In this project, marking a node 'failed' only does one thing: it starts an election if that node was the leader. It doesn't take the node off the ring.</p>",
      followups: ["Why 5 seconds?", "What does a wrong 'failed' decision cost?"] },
    { id: "bully", title: "Picking a leader: the bully algorithm",
      say: "The highest-numbered live node becomes leader. You challenge everyone above you, and if nobody answers, you announce yourself.",
      body: "<p>Steps: node 1 notices the leader is gone and sends 'election!' to nodes 2 and 3. Any of them alive replies 'OK, I'll handle it' and starts its own election upward. The highest live node gets no reply from above, so it declares itself leader and tells everyone. Here, a node waits 3 seconds for that announcement before trying again.</p><p>Worst case it takes about n² messages (every node starts an election), not 'log n' as the project's docs claim. It also assumes the network never splits. If it does, each side elects its own leader ('split brain'). <b>Raft</b>, used by etcd and Kubernetes, prevents that by requiring a majority vote.</p><p><b>Be upfront:</b> in this project the leader is elected and announced, but no booking decision uses it.</p>",
      followups: ["Why bully and not Raft?", "What happens if the network splits?", "What does the leader actually do?"] },
    { id: "cap", title: "Consistency vs availability (CAP)",
      say: "When it can't be sure, this system refuses (503) rather than guessing. That's choosing consistency over availability for that slot.",
      body: "<p>The CAP idea: when the network breaks into parts, a system must choose between always answering (Availability) and never giving a wrong or out-of-date answer (Consistency).</p><p>Here, if a slot's primary or enough copies can't be reached, that booking is refused. Other slots whose nodes are reachable keep working. So availability is decided slot by slot.</p><p>Don't call this system 'strongly consistent' without caveats. A failed write that isn't undone, or two nodes disagreeing on the member list, can still produce odd results.</p>",
      followups: ["Is your system CP or AP?", "Can a client see a booking that returned 503?"] },
    { id: "go", title: "Doing many things at once in Go",
      say: "Background tasks (goroutines) run the web server, heartbeats, failure checks and recovery at the same time. Locks protect shared data.",
      body: "<p>The slot store uses a read-write lock: many readers at once, or one writer alone. The node's shared state (who's alive, who's leader, the member list) has its own lock, plus helper functions that copy the data while holding the lock.</p><p><b>A real bug to own:</b> three places read the member list <i>without</i> the lock (finding the primary, finding replicas, starting an election), while a join can replace that list at the same moment. That's a data race. Fix: always read through the copying helper <code>SnapshotMembership()</code>. Go's race detector (<code>go test -race</code>) would catch it with a concurrent join.</p>",
      followups: ["Where could a data race occur?", "Why a read-write lock for the store?"] }
  ],

  decisions: [
    { choice: "One 'primary' desk per slot instead of a full consensus algorithm (Raft)", why: "Booking only needs one place to order changes to each slot. A primary plus a lock does that in a few dozen lines.", tradeoff: "If the primary crashes, nobody takes over that slot automatically.", alt: "Raft groups per range of slots (used by CockroachDB, TiKV)." },
    { choice: "3 copies, 2 confirmations to write, 2 answers to read", why: "The smallest setup that survives one broken node for both reading and writing.", tradeoff: "Each booking waits for a second machine to confirm, which is slower than one machine.", alt: "Write-to-all and read-from-one for read-heavy apps, or the reverse." },
    { choice: "Hash ring with one position per node", why: "Every node computes the same ownership on its own. Simple.", tradeoff: "Slices of the circle can be very uneven.", alt: "Many positions per node (virtual nodes)." },
    { choice: "Plain HTTP + JSON between nodes", why: "Easy to test with curl, built into Go, works across laptops on Wi-Fi.", tradeoff: "Wordy messages. Timeouts (1.2–2 s) were picked by hand.", alt: "gRPC, a faster binary protocol with built-in deadlines." },
    { choice: "Keep slots in memory only", why: "Keeps the focus on cooperation between nodes. Recovery shows how a node catches up.", tradeoff: "If all three nodes restart together, every booking is lost.", alt: "Save each change to disk (a log) and replay it on start." },
    { choice: "Zero-config node numbers (last part of IP, port 5000 + number)", why: "Easy demo across several laptops.", tradeoff: "Two machines with the same last IP number would collide.", alt: "Random unique IDs plus an address list." },
    { choice: "Send copies one after another", why: "Simplest code for counting confirmations.", tradeoff: "One slow copy delays the whole booking.", alt: "Send to all copies at once, reply as soon as 2 confirm." }
  ],

  numbers: [
    { v: "9", l: "slots (3 stations × 3 slots each)", s: "storage.go DefaultSlotKeys" },
    { v: "3 / 2 / 2", l: "copies / confirmations to write / answers to read", s: "node.go → StartHTTP" },
    { v: "2 s / 5 s", l: "heartbeat interval / silence before 'failed'", s: "heartbeat.go" },
    { v: "3 s", l: "wait for a leader announcement before retrying the election", s: "election.go" },
    { v: "1.2 s", l: "how long the primary waits for each copy", s: "replication.go" },
    { v: "9", l: "test files, one per build phase", s: "internal/phase1…phase9_*_test.go" },
    { v: "~1,700", l: "lines of Go including tests", s: "line count of internal/ and cmd/" }
  ],

  pitch: {
    short: "I built a booking system for electric-car charging slots that runs on a group of identical computers instead of one server. Each slot's data is copied to three computers, and a booking needs two of them to confirm, so the system keeps working if one crashes. To make sure two drivers can never get the same slot, every booking for a slot goes through one computer in charge of that slot, which checks and books it as a single locked step. I also built crash detection, automatic leader election, catch-up after a restart, and adding new computers while it runs. Each piece has its own test.",
    long: [
      "The problem is a classic one: lots of people grabbing a limited thing at the same moment, handled by several machines that can crash. I wanted a slot to never be given to two drivers, and the system to keep answering when a machine dies.",
      "Every machine runs the same Go program and they talk over HTTP. I place machines and slot names on a hash ring. A slot's primary is the first machine clockwise from it, and the next two machines keep copies, so there are three copies in total.",
      "For bookings I chose a 'primary per slot' design instead of a full consensus algorithm. Any machine can receive a booking and forwards it to that slot's primary. The primary locks the slot, checks it's free, books it, increases a version number, and sends the update to the two copies. It only reports success once two machines have it. Reads ask all three copies, need two answers, return the newest version, and fix any copy that's behind.",
      "Around that I added heartbeats every 2 seconds (more than 5 seconds of silence means failed), the bully algorithm to elect a leader, crash recovery where a restarted machine copies the newest data for its slots, and live joining where a new machine is announced to everyone and the ring is recalculated.",
      "I built it in nine phases, each with a test. The key test sends two bookings for the same slot at the same time through two different machines and checks that exactly one succeeds. I also know where it stops short of production. Bookings fail for a slot whose primary is down, a booking that doesn't reach two confirmations isn't undone, and the leader isn't used for bookings yet. I can explain how I'd fix each one."
    ]
  },

  weaknesses: [
    { issue: "The elected leader doesn't actually do anything for bookings.", where: "election.go; each slot's primary comes from hashing.go", answer: "That's right. I built election as its own mechanism. Primaries come from the ring. The next step is to make the leader the only one allowed to change the member list, so every machine always has the same ring. That also prevents two primaries for one slot." },
    { issue: "If a slot's primary is down, that slot can't be booked.", where: "replication.go → forwarding to the primary", answer: "Failure detection marks the node failed but doesn't remove it from the ring. I'd build the ring from live members only, so the next copy becomes primary. Before taking over, it should read the newest version from two copies, and it needs a term number so the old primary's late writes get rejected." },
    { issue: "A booking that fails to reach 2 confirmations isn't undone.", where: "handlePrimaryReserve: the primary books before sending copies", answer: "The driver sees an error, but the slot stays BOOKED on the primary. Fixes: a two-step 'prepare, then commit' with the copies, or an automatic release when confirmations fall short, plus request IDs so a retry returns the original result." },
    { issue: "The member list is read without its lock in three places.", where: "primaryForKey, replicasForKey, StartElection", answer: "That's a data race with a node joining. Always read it through SnapshotMembership(). go test -race with a concurrent join would show it." },
    { issue: "Equal version numbers overwrite each other.", where: "storage.go → ApplyIfNewer uses >=", answer: "Harmless with one primary. If two primaries ever existed, two different bookings with the same number could flip back and forth. I'd use (term, counter) and compare strictly." },
    { issue: "Nothing is saved to disk.", where: "storage.go keeps slots in memory", answer: "If all machines restart together, every booking is lost. I'd write each change to a log on disk and replay it on start, before recovery." },
    { issue: "'Is this address me?' only compares the port.", where: "replication.go → isSelfAddr", answer: "Two machines using the same port would mistake each other for themselves. Compare the full address, or better, node IDs." },
    { issue: "The docs suggest it's strongly consistent.", where: "ALGORITHMS.md", answer: "I'd say instead: in normal operation reads return the latest confirmed booking. Under failures and membership changes it isn't perfectly consistent, for the reasons above." }
  ],

  corrections: [
    { claim: "A node is marked failed after 5 missed heartbeats (10 seconds).", reality: "The timeout is 5 seconds (heartbeats every 2 s), about 2–3 missed beats." },
    { claim: "Bully election finishes in O(log N) messages.", reality: "Bully takes about n² messages in the worst case and about n in the best case." },
    { claim: "The hash ring lives in internal/hashring.go.", reality: "It's internal/hashing.go. quorum.go is an empty placeholder, and the quorum logic is in replication.go." },
    { claim: "Failures are spread through gossip.", reality: "There's no gossip. Every node watches every other node directly." },
    { claim: "No split brain: the highest-ID rule ensures exactly one leader.", reality: "If the network splits, each side elects its own leader. Bully assumes the network doesn't split." },
    { claim: "After any crash, a new leader is elected automatically.", reality: "Only if the crashed node was the known leader. At start nobody is leader (0), so the first election has to be triggered with POST /election/start." }
  ],

  role: {
    summary: "Everything: design, code, tests, docs and demo scripts. 11 commits, 3–12 March 2026.",
    items: [
      "Planned the build in nine phases and wrote a test file for each.",
      "Wrote the hash ring, copying with confirmations, read repair and primary forwarding.",
      "Wrote heartbeats, the bully election, crash recovery and live joining.",
      "Added zero-config startup for running on several laptops.",
      "Wrote the PowerShell demo scripts and a small web dashboard (dev branch).",
      "Wrote the docs: ALGORITHMS.md, DEMO.md, REPORT.md, QUICK_REFERENCE."
    ]
  },

  questions: [
    { lvl: "basic", q: "In one minute, what does this system do?", a: "It books EV charging slots using a group of identical computers. Each slot is stored on three of them, picked with a hash ring. A booking goes to the slot's primary, which checks and books under a lock and needs two computers to confirm. Reads need two answers and fix stale copies. It detects crashes with heartbeats, elects a leader, catches up restarted computers, and lets new ones join." },
    { lvl: "basic", q: "How do you stop two drivers getting the same slot?", a: "Every booking for a slot is sent to one computer, that slot's primary. It does 'is it free? then book it' while holding a lock, so two bookings can't both pass the check. A test sends two simultaneous bookings through two different computers and confirms exactly one succeeds." },
    { lvl: "basic", q: "Why three copies, two to write, two to read?", a: "It's the smallest setup that still works with one computer down, for both bookings and reads. And because 2 + 2 is more than 3, any read group and any write group share at least one computer, so a read can always find the newest confirmed booking." },
    { lvl: "basic", q: "What's a hash ring and why use it?", a: "Computers and slots are hashed onto positions around a circle, and a slot belongs to the next computer clockwise. Every computer can work it out alone, and adding a computer only moves the slots just before it, instead of reshuffling everything." },
    { lvl: "basic", q: "What happens when a computer restarts?", a: "It comes back with empty memory. After a second it asks the other copies about every slot it's responsible for and takes the newest version, as long as two answers came back. Any leftovers get fixed by read repair." },
    { lvl: "basic", q: "How does a new computer join?", a: "It contacts an existing one. That one adds it to the member list and sends the list to everyone. All computers redraw the ring, and each one, including the newcomer, pulls the slots it's now responsible for." },
    { lvl: "deep", q: "Does 'two to write, two to read' make it strongly consistent?", a: "Not by itself. It guarantees overlap. Full consistency also needs every computer to agree on who holds the copies, one ordered writer per slot, and failed writes to be undone. My system can break each of those, through differing member lists, no fencing and no undo. In normal operation reads return the latest confirmed booking." },
    { lvl: "deep", q: "Walk me through a booking when the slot's primary is down.", a: "The receiving computer still calculates the dead one as primary, because failure detection doesn't remove it from the ring. Forwarding times out and the driver gets 503. Fix: compute the ring from live computers, have the next copy take over after reading the newest version from two copies, and use a term number so the old primary's late writes are rejected." },
    { lvl: "deep", q: "A booking returns 'write quorum not satisfied'. What state is the system in?", a: "The primary already wrote BOOKED with a new version, and maybe one copy did too, but the driver was told it failed. If they retry, they get 'already booked'. Fixes: prepare-then-commit, an automatic release on failure, or request IDs so a retry returns the original result." },
    { lvl: "deep", q: "Why send copies one after another, and what does it cost?", a: "It was the simplest correct way to count confirmations. But the booking time becomes the sum of all the waits, and one slow copy delays everything. Better: send to all at once and return as soon as two confirm." },
    { lvl: "deep", q: "Where's the race condition in your code?", a: "The member list is read without its lock when finding a slot's primary and replicas, and when starting an election, while a join can replace it at the same moment. Fix: always read through SnapshotMembership(), which copies it under the lock." },
    { lvl: "deep", q: "How would you add virtual nodes?", a: "Give each computer many positions on the ring by hashing its address with a number attached (addr#0, addr#1, …). When finding copies, walk clockwise and collect distinct computers until you have three, skipping extra positions of computers already picked." },
    { lvl: "deep", q: "Explain the trade-off in your failure detector.", a: "A heartbeat every 2 seconds with a 5-second timeout notices a crash in about 5 to 7 seconds. Shorter is faster but wrongly flags slow computers. Everyone pinging everyone is n² messages, so big systems use gossip or a suspicion score instead." },
    { lvl: "curveball", q: "Why not just use Raft?", a: "For this scope, one primary per slot with a lock showed the idea clearly. But for production Raft is the right choice. It elects leaders by majority vote with terms, so there's no split brain. It keeps a replicated log, so there are no half-done writes. And failover is automatic. I'd run a Raft group per range of slots, like etcd or TiKV." },
    { lvl: "curveball", q: "What does your leader actually do?", a: "Nothing for bookings yet. It's elected and announced, but each slot's primary comes from the ring. I'd make it the only one allowed to change the member list, so every computer shares the same ring. That closes the two-primaries gap." },
    { lvl: "curveball", q: "Two computers both think they're primary for the same slot. What happens?", a: "That can happen if their member lists differ. Both might accept different drivers with the same version number. Copies accept 'equal or newer', so whichever update arrives last wins, and a driver loses a booking they were told succeeded. Prevention: one coordinator for membership, ring versions, and fencing tokens." },
    { lvl: "curveball", q: "Scale this to every charger in India.", a: "Slots become (station, charger, time window). Many virtual nodes, saving to disk, and Raft per range of keys. A simple front layer that knows the ring and routes requests. Gossip instead of all-to-all heartbeats. Request IDs so retries are safe. Holds that expire if unpaid. Copies spread across data centres." },
    { lvl: "curveball", q: "Your docs say O(log N) for bully. Is that right?", a: "No, that's a mistake in my doc. Bully needs about n² messages in the worst case, when the lowest computer notices first and every higher one starts its own election. It's about n in the best case." }
  ]
};
