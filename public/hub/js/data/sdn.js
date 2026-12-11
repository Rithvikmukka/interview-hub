/* SDN disaster network. Beginner-first rewrite. Facts verified against src/sdn-disaster-network on 2026-12-11. */
window.PROJECTS = window.PROJECTS || {};
window.PROJECTS.sdn = {
  id: "sdn",
  order: 3,
  priority: true,
  title: "A Smart Emergency Network for Disasters (SDN)",
  short: "SDN disaster network",
  tagline: "A simulated network for two flooded districts where an operator types one command, like 'switch to evacuation mode', and every switch changes its routes, bandwidth guarantees and access rules together. It keeps working when cables, switches or the controller fail.",
  repo: "https://github.com/VasudevKishor/sdn-disaster-network",
  local: "src/sdn-disaster-network",
  stack: ["Mininet (network simulator)", "Open vSwitch (software switches)", "Ryu controller (Python)", "OpenFlow 1.3", "Linux HTB queues (bandwidth control)", "Linux bonding (backup network cards)", "iperf, tcpdump (measuring)", "Ubuntu Linux"],
  team: "A four-person university project (the repo belongs to VasudevKishor). You wrote 4 of its 5 commits, including the main ~10,000-line implementation, a fix to the demo engine, the final test record and the operations guide. You got into SDN out of your own interest first (your notes, 5 October 2026).",
  foundations: ["network", "speed", "program-server"],

  intro: {
    story: [
      "Picture a flood hitting two neighbouring districts. Hospitals, rescue teams in the field, shelters and two command centres all depend on a computer network to talk to each other. Some cables are cut. The backup connection between the districts is much slower. And what matters most keeps changing: during evacuation, dispatch orders must get through; during search and rescue, drone video needs room; routine big file transfers should be pushed aside.",
      "In a normal network, every switch and router is configured on its own. Changing priorities across the whole network means logging in to many boxes one by one, quickly and without mistakes, in the middle of a disaster.",
      "Software-Defined Networking (SDN) changes that. The switches become simple: they follow a rule table. One central program, the controller, sees the whole network and writes those tables. So 'switch to evacuation mode' can become exact, coordinated changes on all 20 switches at once, checked one by one, and undone if something goes wrong.",
      "This project builds that in a simulator on one laptop: 20 switches, 24 connected computers (command centres, hospitals, field bases, shelters) across two districts. It proves with measurements that it protects urgent traffic, reroutes around failures in about a second, and handles partial failures honestly."
    ],
    analogy: {
      title: "The analogy: a city's traffic control centre",
      text: "Think of each network switch as a traffic light at a junction, and packets as cars. In a normal network, each junction has its own timer, set by someone who visited it. SDN is a central traffic control room that sees every road on one screen and can change every light from there. When a bridge collapses (a cable fails), the control room redirects cars onto other roads. When there's an evacuation, it gives ambulances and buses dedicated lanes (bandwidth guarantees) and squeezes delivery lorries into one slow lane. It also checks each change reached each junction, and puts the old plan back if it didn't."
    },
    why: "Big companies run their networks this way: Google's data-centre and wide-area networks, cloud providers, mobile operators. This project covers the core ideas they rely on: central control, rule tables, guaranteed bandwidth, failover, and safe rollout of changes."
  },

  basics: [
    { t: "SDN", d: "Software-Defined Networking. The 'brain' (deciding where traffic goes) is taken out of each switch and put in one central program, the controller.", ex: "The controller tells all 20 switches what to do." },
    { t: "switch", d: "A box that connects computers and forwards packets between them. Here they're Open vSwitch, a software switch, running inside the simulator.", ex: "bb1, aag1, and so on are switches." },
    { t: "controller", d: "The central program that sees the whole network and writes rules into every switch. Here it's Ryu, written in Python.", ex: "A cable fails → the controller computes new routes → installs them." },
    { t: "control plane / data plane", d: "Control plane = deciding where traffic should go (the brain). Data plane = actually moving the packets (the muscles).", ex: "The controller is the control plane. The switches' rule tables are the data plane." },
    { t: "OpenFlow", d: "The standard language a controller uses to send rules to switches.", ex: "'If a packet comes from port 3 going to 10.31.1.10, send it out of port 1.'" },
    { t: "flow rule", d: "One line in a switch's table: a match (which packets) and actions (what to do with them).", ex: "Match: hospital → command centre on TCP 9006. Action: put in queue 5, send out port 2." },
    { t: "Mininet", d: "A tool that creates a fake network of switches and computers inside one Linux machine, so you can test without real hardware.", ex: "One laptop runs 20 switches and 24 hosts." },
    { t: "host / endpoint", d: "A computer at the edge of the network, like a hospital PC or a field team's laptop.", ex: "ah1 = a hospital host in district A." },
    { t: "bandwidth", d: "How much data per second a link can carry, measured in Mbps.", ex: "Host links are 50 Mbps. The slow backup is 25 Mbps." },
    { t: "queue", d: "A waiting line for packets at a switch port. Separate queues let important traffic skip ahead of less important traffic.", ex: "Medical traffic in queue 1, bulk in queue 2." },
    { t: "HTB", d: "Hierarchical Token Bucket. A Linux feature giving each queue a guaranteed minimum speed and a maximum speed.", ex: "Medical: at least 4 Mbps, at most 8." },
    { t: "QoS", d: "Quality of Service: treating some traffic better than others, by priority or guaranteed bandwidth.", ex: "Dispatch messages always get through, even when the link is full." },
    { t: "profile", d: "A named set of priorities for a situation. Each traffic type gets a minimum, a desired and a maximum speed.", ex: "normal, evacuation, search-and-rescue, degraded." },
    { t: "admission control", d: "Only promising bandwidth if there's actually room. Otherwise the promise is reduced or refused.", ex: "No room for video's minimum → video is rejected, not half-promised." },
    { t: "latency / RTT", d: "How long a message takes to get there and back. p95 means the slowest 5% of messages.", ex: "Protected traffic p95 ≈ 30 ms; bulk ≈ 360 ms." },
    { t: "failover", d: "Automatically switching to a backup when something breaks.", ex: "A hospital's switch dies → its second network card takes over." },
    { t: "bonding", d: "A Linux feature that joins two network cards as one, with one active and one on standby, sharing the same address.", ex: "The hospital PC has eth0 on switch 1 and eth1 on switch 2." },
    { t: "ARP", d: "How a computer asks 'who has this IP address? Tell me your hardware (MAC) address.' Normally it's shouted to everyone.", ex: "Here the controller answers ARP directly, so nothing is shouted across the network." },
    { t: "spoofing", d: "Pretending to be another computer by copying its IP or MAC address.", ex: "A guest device copies a field laptop's addresses → dropped." },
    { t: "rollback", d: "Putting the previous settings back when an update fails partway.", ex: "Version 2 fails on one switch → restore version 1." },
    { t: "BFS", d: "Breadth-first search: a simple way to find the route with the fewest hops between two points.", ex: "Field base A → command centre B in 5 hops." }
  ],

  problem: [
    "Two districts are flooding. One district's main link is down, and a slower backup remains. Hospitals, field teams and shelters must still reach their command centre, and the two command centres must coordinate.",
    "Priorities change hour by hour: protect dispatch messages during evacuation, make room for drone video during search, push aside routine bulk transfers, and connect a new field device that should reach only one service.",
    "Each of these can be done with normal networking tools. The hard part is doing many coordinated changes across many switches quickly, correctly, with proof that they took effect, and being honest about what didn't."
  ],

  architecture: {
    caption: "Three layers of switches across two districts, a central controller, and a separate policy program. Click any box.",
    nodes: [
      { id: "op", label: "Policy operator", x: 18, y: 8, kind: "external",
        detail: "A separate program the operator runs. You say 'switch to evacuation'. It checks the request, works out who gets how much bandwidth on which route (admission control), builds the queues and rules, writes them into each switch, reads them back to confirm, and can pause or roll back.",
        files: ["policy/operator.py", "policy/model.py", "policy/deploy.py"] },
      { id: "ctl", label: "Controller (Ryu)", x: 60, y: 8, kind: "core",
        detail: "The central brain. It knows which switches and cables are working, notices when a hospital PC switches to its backup card, answers ARP questions itself so nothing is broadcast, installs the basic routes, and every half second publishes a map of the live network for the policy operator.",
        files: ["controller/policy_app.py", "controller/expanded_app.py", "controller/phase2_app.py"] },
      { id: "bb", label: "Backbone (4 switches)", x: 50, y: 32, kind: "core",
        detail: "The core connecting the two districts, with several paths of different speeds: 100, 100, 100, 50, 50 and 25 Mbps. The 25 Mbps link is the slow backup.",
        files: ["config/expanded.py"] },
      { id: "agA", label: "District A middle layer", x: 22, y: 55, kind: "core",
        detail: "Two 'aggregation' switches that collect traffic from the local sites and pass it up to the backbone, each connected to two backbone switches for redundancy.",
        files: ["config/expanded.py"] },
      { id: "agB", label: "District B middle layer", x: 78, y: 55, kind: "core",
        detail: "A mirror image of district A.",
        files: ["config/expanded.py"] },
      { id: "sitesA", label: "District A sites", x: 22, y: 80, kind: "support",
        detail: "Command centres, hospitals, a field base, a shelter and guests. Command centres and hospitals have two access switches each, and their PCs have two network cards (one on each), so one switch dying doesn't cut them off. Field and shelter sites have one switch.",
        files: ["topology/phase2_topo.py"] },
      { id: "sitesB", label: "District B sites", x: 78, y: 80, kind: "support",
        detail: "Same layout. 24 endpoints in total, which makes 552 one-way pairs (24 × 23), and every pair was tested live.",
        files: ["config/expanded.py"] },
      { id: "q", label: "Bandwidth queues", x: 50, y: 80, kind: "store",
        detail: "On each outgoing switch port, one small queue (0.5 Mbps) is kept for health checks, plus one queue per admitted service with a guaranteed minimum and a maximum. Queue numbers include the policy version, so old and new can coexist during an update.",
        files: ["policy/backend.py"] }
    ],
    edges: [["op","ctl"],["ctl","bb"],["bb","agA"],["bb","agB"],["agA","sitesA"],["agB","sitesB"],["op","q"]]
  },

  flows: [
    {
      id: "profile",
      title: "The operator switches the network to 'evacuation'",
      steps: [
        { t: "Look at the live network", b: "The policy operator reads the controller's latest map: which switches are online, which cables are up, which card each hospital PC is using.", f: "policy/operator.py" },
        { t: "Check the request makes sense", b: "Does the profile exist? Are the devices registered? Is every minimum ≤ desired ≤ maximum ≤ 50 Mbps? Do any 'avoid this switch' instructions name real switches?", f: "policy/model.py → validate()" },
        { t: "Hand out bandwidth, most important first", b: "Services go in order: dispatch, medical, shelter, video, bulk. For each, try up to 4 possible routes. On each route, find the tightest port: its capacity minus 0.5 Mbps kept for health checks minus what's already promised. Give the service its desired speed if it fits, a reduced speed if at least its minimum fits, or reject it.", f: "model.plan()" },
        { t: "Turn decisions into rules", b: "For each admitted service, create a queue with the guaranteed minimum on every port along its route, and an exact rule on every switch: 'packets from X to Y on this port number → this queue → out this port'.", f: "model.flow()" },
        { t: "Prepare queues for old and new together", b: "During the switch-over, some switches still use the old rules and some the new ones. So queues for both versions are set up first, and checked to fit together.", f: "deploy.stage()" },
        { t: "Update switch by switch, and check", b: "Write each switch's rules, read them back to confirm, and mark it 'verified'. If one fails, stop and report 'partial'. It can also pause after a set number of switches.", f: "deploy.resume()" },
        { t: "Undo if needed", b: "Rollback restores the previous version on every switch it can reach. A switch it can't reach is reported as 'unverified', never falsely as 'done'.", f: "deploy.rollback()" }
      ]
    },
    {
      id: "failover",
      title: "The switch under a hospital dies",
      steps: [
        { t: "The cable goes dead", b: "The hospital PC's active network card loses its connection. Linux bonding checks every 100 ms, so within that time it switches to the second card, plugged into a different switch. The IP and MAC addresses stay the same.", f: "bonding config" },
        { t: "The controller notices", b: "The controller hears the switch disconnect. Traffic from the hospital now arrives on its backup port, and the controller accepts it only because that port is one of the hospital's two registered connections. The same addresses anywhere else would be treated as spoofing.", f: "phase2_app.py" },
        { t: "Recompute the routes", b: "The controller recalculates shortest routes for every allowed pair, and changes only the rules that differ. It installs them from the destination end backwards, so no switch sends traffic into a path that isn't ready yet.", f: "expanded_app.py → reconcile()" },
        { t: "Confirm it works", b: "Health-check packets travel the new route. Measured: working again 0.74–1.05 s after an access switch or cable failure, 1.13–1.40 s after a middle-layer switch, about 0.80 s after a backbone cable.", f: "monitoring/path_monitor.py" },
        { t: "Don't flip back", b: "When the first card comes back, the PC stays on the working backup instead of switching again, which avoids a second interruption.", f: "primary_reselect=failure" }
      ]
    }
  ],

  sim: "sdn",

  concepts: [
    { id: "sdn", title: "What SDN is, and why use it here",
      say: "SDN takes the decision-making out of each switch and puts it in one central controller, which programs all the switches. We use it because disaster changes must hit many switches consistently and quickly.",
      body: "<p>A traditional network is like a group of shop managers who each run their own shop. To change a policy, you visit every shop. In SDN, the shops (switches) just follow a rulebook, and head office (the controller) writes every shop's rulebook from one view of the whole chain.</p><p><b>Be honest about why:</b> every single feature we use (routing, priority queues, access lists) exists without SDN. What SDN adds here is <b>coordination and checking</b>. One 'evacuation' command becomes routes, queues and access rules on 20 switches, worked out from the live network, and confirmed switch by switch.</p><p>History you can mention: Ethane (2007) put access control in one central program, OpenFlow (2008) made a standard language for switches, and Google's B4 network used central control to manage traffic between data centres.</p>",
      followups: ["Why not just configure normal QoS?", "What happens if the controller dies?"] },
    { id: "openflow", title: "Switch rule tables (OpenFlow)",
      say: "Each switch checks every packet against a list of rules, ordered by priority. The highest-priority match wins and its actions run. If nothing matches, the switch asks the controller.",
      body: "<p>A rule has a <b>match</b> (which port it came in on, source and destination addresses, protocol, port numbers), a <b>priority</b>, <b>actions</b> (send out of port N, put in queue N, rewrite an address), and a <b>cookie</b>, a label saying who wrote it.</p><p>Priorities used: drop broken-up ('fragmented') packets highest, then service rules, then health checks, then basic routes, and finally 'no match → ask the controller' at the bottom.</p><p><b>Cookies matter</b> because two programs write into the same switches: the controller labels its rules 0xD152…, the policy operator 0xD153…. When one deletes 'its' rules, it deletes by label, so it never wipes the other's.</p><p><b>Reactive vs proactive:</b> the first phase installed rules when the first packet arrived (reactive). Later phases install routes before any traffic (proactive). That's faster, and it keeps working even if the controller dies.</p>",
      followups: ["Reactive vs proactive?", "Why label rules with cookies?"] },
    { id: "qos", title: "Guaranteed bandwidth: queues and admission control",
      say: "Each port gets a queue per service with a guaranteed minimum and a maximum. Admission control makes sure the minimums on each port add up to less than its capacity. Otherwise the guarantee is a lie.",
      body: "<p>A 50 Mbps cable is like a road with 50 lanes. A queue with 'minimum 4, maximum 8' means: this service always gets at least 4 lanes when it needs them, and can borrow up to 8 if others are free.</p><p>Guarantees only work if you don't promise more lanes than exist. So before promising, admission control checks every port on the route: capacity − 0.5 Mbps kept free for health checks − what's already promised. Services are handled in priority order, so dispatch is placed before bulk can grab the room.</p><p>Profiles (minimum / desired / maximum in Mbps): in <i>normal</i>, medical gets 1 / 2 / 8 and bulk 0.1 / 0.5 / 30. In <i>evacuation</i>, dispatch gets 1 / 2 / 4, medical 1 / 4 / 8, shelter 1 / 4 / 8, and bulk is squeezed to 0.1 / 0.25 / 1. <i>search-and-rescue</i> gives video 2 / 12 / 18. <i>degraded</i> switches video and bulk off.</p><p><b>First measurement</b> (two 35 Mbps streams into one 50 Mbps port): the protected stream got 36.6 Mbps with p95 delay ~30 ms, and bulk was held to 3.7 Mbps with p95 ~360 ms.</p>",
      followups: ["Minimum vs maximum rate?", "Why is admission control needed?", "Why did bulk's delay rise so much?"] },
    { id: "routing", title: "Routing, virtual gateways and failover",
      say: "Routes are the fewest-hops path over switches and cables that are actually working. The first switch also acts as the 'router' between sites. Critical PCs have two network cards on two switches.",
      body: "<p><b>Finding a route:</b> BFS finds the path with the fewest hops, using only working switches and cables. It doesn't consider speed. Speed only matters for services with guarantees, which admission control places on suitable routes.</p><p><b>No real routers:</b> normally, moving between networks needs a router. Here, each site has a pretend ('virtual') gateway address. When a packet leaves a site, the first switch does the router's job: it lowers the packet's hop counter (TTL) and rewrites its hardware addresses. So the network behaves as if there's a router, with no router box.</p><p><b>Failover:</b> critical PCs bond two cards. One is active, the other is on standby on a different switch.</p><p><b>Updating routes safely:</b> after any change, only the differing rules are changed, and they're installed from the destination end backwards. This is <i>not</i> an all-at-once update across the network, and we say so.</p>",
      followups: ["Why install from the destination end first?", "How do you tell failover from spoofing?"] },
    { id: "security", title: "Who's allowed in: access control and anti-spoofing",
      say: "Every device is registered with its IP address, hardware address and allowed switch ports. Traffic that doesn't match all three is dropped. Services are allowed one exact connection at a time, and everything else is blocked.",
      body: "<p>Think of a building where every badge is tied to a name, a photo and the doors you may use. Show up at the wrong door, or with someone else's photo, and you're refused.</p><p>Here, each device has a registered IP, MAC and port. The controller only answers 'who has this IP?' (ARP) questions at the registered port. Unusual traffic types that could hide what they are (IPv6, fragmented packets) are dropped.</p><p>Permissions are exact. For example, the new field device af3 may reach command centre ac2 only on TCP port 9006. In the demo, a guest copying af3's addresses from a different port is rejected, and simply registering doesn't grant access.</p><p><b>Not claimed:</b> real cryptographic login for devices. In the real world that would be 802.1X or MACsec.</p>",
      followups: ["Is this real authentication?", "Why drop fragmented packets?"] },
    { id: "deploy", title: "Updating 20 switches safely",
      say: "You can't change 20 switches at the exact same instant, so we make the in-between moment safe and visible: queues for both versions first, then one switch at a time with a read-back check, honest 'partial' status, and rollback.",
      body: "<p>The problem: during an update, a packet might cross a switch with new rules and then one with old rules, and get lost. Researchers call the fix a 'consistent update'.</p><p>Our approach: (1) set up queues for both versions, (2) update one switch at a time in a chosen order, reading back to confirm, (3) stop at the first failure and say 'partial', (4) rollback restores the old version where possible and marks unreachable switches 'unverified'. Version numbers are built into queue numbers and rule labels, so old and new can live side by side.</p><p>Demo 4 shows something important: a switch cut off from the controller mid-update <b>keeps forwarding</b> with its old rules. The network doesn't stop when its brain is unreachable.</p>",
      followups: ["What's a consistent update?", "What does 'unverified' mean?"] },
    { id: "testing", title: "How it was proven",
      say: "Each phase had a gate: offline tests using real switch messages, plus live tests run three full times with the raw evidence saved and checked.",
      body: "<p>198 offline tests. Live tests set up their own network, refuse to run if something else is using it, and save raw evidence: packet captures, queue counters, rule snapshots.</p><p>In the full network, all 552 one-way pairs were tested with captures at the receiver, plus spoofing, failover at every critical site, middle-layer and backbone failures, and a load test.</p><p><b>Honest-measurement stories:</b> iperf's '10M' means binary megabits, so a '40 Mbps' load was really 41.94 Mbps, and the claim was corrected. An early load test failed with 1.6-second delays because measurements started before all streams were running. Fixing the order gave 47–55 ms.</p>",
      followups: ["What went wrong during testing?"] }
  ],

  decisions: [
    { choice: "Simulate with Mininet + Open vSwitch + Ryu", why: "Real switch software and a real controller on one laptop, repeatable.", tradeoff: "No radio or satellite effects, and timing depends on the laptop.", alt: "Bigger controllers (ONOS), or programmable hardware (P4)." },
    { choice: "Install routes in advance (proactive)", why: "No delay on the first packet, and forwarding survives a controller outage.", tradeoff: "Many more rules up front.", alt: "Install on first packet (reactive), as in phase 1." },
    { choice: "Fewest-hops routes, speed only for guaranteed services", why: "Simple and predictable.", tradeoff: "Ordinary traffic can pile onto one cable.", alt: "Routes that prefer free capacity." },
    { choice: "Policy operator separate from the controller", why: "Keeps the controller small. Policy can crash or restart without breaking routing.", tradeoff: "Two programs write to the same switches, solved with rule labels (cookies).", alt: "One combined controller with an API." },
    { choice: "Minimum / desired / maximum per traffic type", why: "Matches how operators think: what's needed to function, the target, and a cap.", tradeoff: "Handing out in priority order isn't always the best possible fit.", alt: "A mathematical optimizer placing everything at once." },
    { choice: "Change only the differing rules, destination end first", why: "Fewer changes and fewer dropped packets.", tradeoff: "Not all-at-once, so a brief mix of old and new is possible.", alt: "Version-tagged two-phase updates." },
    { choice: "Bonded network cards for failover", why: "A standard Linux feature, same address, under a second.", tradeoff: "Only notices a failure on its own cable.", alt: "Redundant gateways, or retries in the application." }
  ],

  numbers: [
    { v: "20 / 24 / 2", l: "switches / endpoints / districts", s: "config/expanded.py" },
    { v: "552", l: "one-way endpoint pairs tested live", s: "tests/expanded_harness.py" },
    { v: "36.6 vs 3.7 Mbps", l: "protected vs bulk speed when competing", s: "HANDOFF.md" },
    { v: "~30 ms vs ~360 ms", l: "p95 delay: protected vs bulk", s: "HANDOFF.md" },
    { v: "0.74–1.05 s", l: "recovery after an access switch or cable fails", s: "HANDOFF.md" },
    { v: "1.13–1.40 s", l: "recovery after a middle-layer switch fails", s: "HANDOFF.md" },
    { v: "100% → 69% → 100%", l: "urgent messages on time: normal, under bulk load, after evacuation mode", s: "docs/15_phase4_demos.md" },
    { v: "3.3 → 215 → 3.4 ms", l: "p95 delay of urgent messages: normal, under bulk load, after evacuation mode", s: "HANDOFF.md (16 Oct 2026 run)" },
    { v: "38 → 1 Mbps", l: "bulk traffic before and after evacuation mode", s: "docs/15_phase4_demos.md" },
    { v: "198", l: "offline tests", s: "phase 4 gate record" },
    { v: "3×", l: "full live test repetitions", s: "monitoring/evidence" },
    { v: "0.5 Mbps", l: "kept free on every port for health checks", s: "config/incident.py" }
  ],

  pitch: {
    short: "We built a simulated emergency network for two flooded districts: 20 software switches and 24 devices across command centres, hospitals, field bases and shelters, all controlled by a central SDN controller. An operator picks a mode like 'evacuation', and a policy engine turns it into guaranteed bandwidth per service, exact routes and access rules on every switch, while checking the guarantees actually fit. It reroutes around failures in about a second, moves hospitals to a backup switch automatically, and rolls out changes switch by switch with checks and rollback. In our congestion test, urgent messages on time fell from 100% to 69% under heavy bulk traffic and went back to 100% after switching to evacuation mode. I wrote most of the code.",
    long: [
      "In a disaster, cables fail, backup links are slower, and what matters most changes by the hour. We asked whether SDN can apply those decisions across a whole network consistently, and measurably.",
      "We're careful about why SDN. Normal networks can do each piece. What SDN adds is one place that turns an operator's decision into coordinated, checked changes on many switches.",
      "Phase 1 was a 3-switch network with exact per-connection rules, spoofing protection and two priority queues. When two 35 Mbps streams fought over a 50 Mbps link, the protected one got 36.6 Mbps at about 30 ms delay, and bulk was held to 3.7 Mbps.",
      "Phase 2 added routing and failover across 20 switches. Routes are the fewest-hops path over working links, installed in advance. The first switch acts as a virtual router. Critical PCs have two bonded network cards on two switches. On any failure the controller changes only the rules that differ, destination end first. We tested all 552 device pairs and measured recovery at roughly 0.7 to 1.4 seconds.",
      "Phase 3 was the policy engine. Each mode gives each traffic type a minimum, desired and maximum speed. Admission control goes through services in priority order, tries up to four routes, checks every port's remaining capacity, and admits at full speed, a reduced speed, or rejects. Then it builds queues and rules and deploys them switch by switch, reading them back, with pause, partial status and rollback.",
      "Phase 4 was four live demos, one per team member: congestion, rerouting around a failure, adding a new device, and rolling back a half-finished update while one switch is cut off from the controller. All passed three full checked runs and 198 offline tests.",
      "I wrote most of the repo, including the controllers, policy engine, test harnesses and operations guide. My favourite bug: the switch rejected our rules because the controller library wrote fields in an order the switch didn't accept, and I had to read the raw message format to find it."
    ]
  },

  weaknesses: [
    { issue: "Only one controller.", where: "a single Ryu process", answer: "If it dies, switches keep forwarding (demo 4 proves it), but nothing can adapt. Production would run a cluster of controllers that agree with each other (for example ONOS with Raft)." },
    { issue: "Updates aren't all-at-once.", where: "deploy.py, reconcile()", answer: "We install destination-first, check each switch, and report partial states honestly. True all-at-once needs version-tagged two-phase updates." },
    { issue: "Ordinary routes ignore link speed.", where: "routes use fewest hops", answer: "Guaranteed services are placed by capacity. Ordinary traffic can still crowd one link. Routing by free capacity would fix that." },
    { issue: "Device identity is just registered addresses.", where: "config inventories", answer: "It stops casual spoofing, not a determined attacker with physical access. Real device authentication (802.1X or certificates) is the fix." },
    { issue: "Bandwidth is handed out in priority order, not optimally.", where: "model.plan()", answer: "A later service might be rejected when a cleverer arrangement would fit both. That's acceptable because priority is intentional. An optimizer is the upgrade." },
    { issue: "Simulation only.", where: "Mininet on one machine", answer: "No radio, satellite or power failures, and timing depends on the laptop. We state that boundary in the plan." },
    { issue: "Comparison experiments not finished.", where: "README phases 5–6", answer: "The planned comparison against fixed QoS and plain best-effort across many workloads is still pending. Phase 4 shows one controlled congestion case." }
  ],

  corrections: [
    { claim: "'SDN gives QoS and failover that normal networks can't.'", reality: "Don't say this. Normal networks can do each piece. The claim is coordinated, checked, mode-driven change across many switches." },
    { claim: "'Policy updates are atomic across the network.'", reality: "They're not. They're ordered, checked per switch, with partial status and rollback." },
    { claim: "'Recovery under a second.'", reality: "0.74–1.05 s for access/cable, 1.13–1.40 s for the middle layer, ~0.80 s for a backbone cable, measured as the first successful health check." },
    { claim: "'Authenticated devices.'", reality: "Registered address and port checks, not cryptographic authentication." },
    { claim: "'40 Mbps load test.'", reality: "iperf's 10M is binary, so it was really about 41.94 Mbps." }
  ],

  role: {
    summary: "Main implementer: 4 of 5 commits and most of the code and docs (October 2026).",
    items: [
      "Wrote the phased implementation: controllers, policy engine (model, deployment, operator), network inventories and layouts, live test harnesses and 15 docs.",
      "Fixed routing for the new-device demo in the demo engine, with tests.",
      "Ran and recorded the final Phase 4 test gate (three full checked runs).",
      "Wrote PROJECT_GUIDE.md: how to launch, demo, validate and troubleshoot.",
      "Studied Ryu and Mininet on your own before the project."
    ],
    caution: "It's a four-person project with one demo per member. Say 'we' for the project and 'I' for what you built. Know all four demos, since you wrote the engine that runs them."
  },

  questions: [
    { lvl: "basic", q: "Explain the project in one minute.", a: "A simulated emergency network for two flooded districts: 20 switches, 24 devices, and a central SDN controller with a policy engine. An operator picks a mode like 'evacuation', and we work out guaranteed bandwidth, routes and access rules, roll them out switch by switch with checks and rollback, and reroute around failures in about a second. Urgent on-time delivery went from 69% back to 100% after switching to evacuation mode." },
    { lvl: "basic", q: "What is SDN?", a: "Software-Defined Networking separates deciding where traffic goes (the control plane) from moving it (the data plane). Switches just follow rule tables, and a central controller with a view of the whole network writes those rules using a protocol like OpenFlow." },
    { lvl: "basic", q: "Why use SDN here?", a: "Not because the features need it, since normal networks can prioritize and reroute. It's because disaster changes have to be applied consistently across many switches from one live view, and checked. One 'evacuation' command becomes coordinated changes on 20 switches." },
    { lvl: "basic", q: "What tools did you use?", a: "Mininet to simulate the network, Open vSwitch as the switches, Ryu as the controller using OpenFlow 1.3, Linux HTB queues for bandwidth guarantees, Linux bonding for backup network cards, and iperf and tcpdump to measure." },
    { lvl: "basic", q: "How does a message get from a field base in district A to the command centre in B?", a: "The PC asks for its gateway's address, and the controller answers directly. The first switch matches the exact rule, acts as the router (lowers the hop count, rewrites addresses), puts the packet in the right queue and sends it on. Every later switch just forwards along the pre-computed route: middle layer, backbone, B's middle layer, B's access switch." },
    { lvl: "basic", q: "What did you personally do?", a: "I wrote most of the repo: the controllers, the policy engine and deployment, the network layouts, the live test harnesses and docs. I fixed the routing bug in the new-device demo, ran the final test gate, and wrote the operations guide. The four demos were split one per team member." },
    { lvl: "deep", q: "How does admission control work?", a: "Services are handled in priority order. For each, try up to four routes. On each route, find the tightest port: capacity minus 0.5 Mbps reserve minus what's already promised. Give the desired speed if it fits, a reduced speed if at least the minimum fits, otherwise reject. Then reserve it on every port. If an essential service can't fit, strict mode aborts the whole plan." },
    { lvl: "deep", q: "What's the difference between a queue's minimum and maximum rate?", a: "The minimum is guaranteed when the link is busy. The maximum is a ceiling even when the link is empty. In between, a service can borrow unused bandwidth. That's why bulk used 38 Mbps in normal mode, then dropped to about 1 Mbps when evacuation capped it." },
    { lvl: "deep", q: "Why install rules from the destination end first?", a: "If the first switch starts sending on a new route before later switches have the matching rules, packets arrive where nothing knows what to do with them and get dropped. Building from the far end back means a route is complete before any traffic enters it." },
    { lvl: "deep", q: "What happens if the controller crashes?", a: "Routes were installed in advance with no expiry, so switches keep forwarding as before. Demo 4 shows a switch cut off mid-update still working. What's lost is adapting: no rerouting on new failures, no mode changes, and no answers to new address questions." },
    { lvl: "deep", q: "How do you tell a failover from spoofing?", a: "Each critical device is registered with exactly two allowed connections, its two cards on two switches. Seeing it on either is accepted as a move. The same addresses on any other port are dropped as spoofing." },
    { lvl: "deep", q: "Tell me about a hard bug.", a: "Open vSwitch kept rejecting our 'drop fragmented packets' rule with a prerequisite error. The Ryu library writes match fields in its own numeric order, which put the fragment field before the field saying 'this is an IP packet', and Open vSwitch checks them in order. I wrote a helper that keeps Ryu's format but moves that field after its prerequisites. Small fix, but I had to read the raw message format to find it." },
    { lvl: "deep", q: "How did you measure 'on time'?", a: "In the congestion demo, the hospital sends 8 KB messages, 250 per second, to an echo server. A message is on time if its echo comes back within 250 ms of when it was meant to be sent. Passing needs 95%+ on time and the slowest 5% under 250 ms. Late, missing or blocked messages count as failures." },
    { lvl: "curveball", q: "Couldn't you do all this with normal QoS and routing protocols?", a: "Mostly, yes. Fixed priority markings give priority, and routing protocols reroute. What you don't easily get is changing the whole network's guarantees by situation, checking they fit, exact per-service access, and a checked switch-by-switch rollout with rollback. We planned a fair comparison against fixed QoS as phase 5." },
    { lvl: "curveball", q: "Are your updates consistent?", a: "Not perfectly, and we don't claim they are. We make the in-between safe in practice: queues for both versions, destination-first installation, a check on every switch, and honest partial status. Perfect consistency needs version-tagged two-phase updates." },
    { lvl: "curveball", q: "How would this scale to a real state-wide network?", a: "A cluster of controllers for reliability, rules covering address ranges instead of every pair, an optimizer for bandwidth placement, real device authentication, profiles driven by live measurements, and links to the radio, cellular and satellite parts we deliberately left out." },
    { lvl: "curveball", q: "Why did bulk traffic's delay jump to 360 ms?", a: "Bulk tried to send 35 Mbps but was capped at 5, so its queue filled up and every packet waited in line. Protected traffic had its own queue with a 40 Mbps guarantee, so it never waited behind bulk." }
  ]
};
