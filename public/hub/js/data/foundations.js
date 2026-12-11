/* Shared beginner foundations. Every project page links here.
   Written for someone who has never studied computer science. */
window.FOUNDATIONS = [
  {
    id: "program-server",
    title: "Programs, computers and servers",
    plain: "A program is a list of instructions a computer follows. A server is just a program that sits and waits for other programs to ask it for something, then answers.",
    analogy: "A server is like a shop counter. It doesn't go out looking for customers. It waits, someone walks up and asks for something, and it hands it over.",
    detail: "<p>When people say 'the server is down', they mean that waiting program has stopped, or the computer it runs on has stopped. One physical computer can run many servers at once. Each one listens on a different <b>port</b> (a numbered door, like door 3000 or door 5001).</p><p>In these projects, 'node' means the same thing: one running copy of a program that is part of a bigger group.</p>"
  },
  {
    id: "client-request",
    title: "Clients, requests and responses (HTTP and APIs)",
    plain: "A client is whoever asks. A request is the question, and a response is the answer. HTTP is the standard format for these messages on the web. An API is the list of questions a server agrees to answer.",
    analogy: "A restaurant menu is the API: it lists what you're allowed to order. Your order is the request, and the plate that comes back is the response.",
    detail: "<p>A request has a <b>method</b> (GET means 'give me something', POST means 'here is something, act on it') and an <b>address</b> like <code>/reserve</code>. The response has a <b>status code</b>, a number that says how it went:</p><ul><li><b>200</b>: OK, it worked.</li><li><b>409</b>: Conflict, for example the slot is already taken.</li><li><b>503</b>: Service unavailable, so the server can't do it right now.</li><li><b>401 / 403</b>: you're not logged in / you're not allowed.</li></ul><p><b>JSON</b> is the usual text format for the data inside, like <code>{\"slot\": \"A1\", \"vehicle\": \"EV101\"}</code>.</p>"
  },
  {
    id: "database",
    title: "Databases",
    plain: "A database is an organised, long-term store of information that many programs can read and change safely. Most look like a set of tables with rows and columns.",
    analogy: "Think of a very strict spreadsheet. Every column has a fixed type, and it never forgets what you saved, even if the computer restarts.",
    detail: "<p><b>PostgreSQL</b> ('Postgres') is a popular free database. <b>Supabase</b> is a service that runs Postgres for you and adds login features. Memory (RAM) is different: it's fast, but wiped when a program stops. Storing something 'in memory' means it disappears on restart.</p>"
  },
  {
    id: "network",
    title: "Networks, packets and addresses",
    plain: "Computers talk by sending small chunks of data called packets. Each packet carries addresses saying where it came from and where it's going. Devices in between, called switches and routers, pass it along.",
    analogy: "Sending a big file is like posting a book one page at a time. Each page goes in its own envelope (a packet) with a to-address and a from-address. Post offices (switches and routers) read the envelope and pass it on.",
    detail: "<ul><li><b>IP address</b> (like 10.30.1.10): the computer's address on the network, like a street address.</li><li><b>MAC address</b> (like 02:31:01:01:01:01): the hardware ID of a network card, like a person's name on a doorbell.</li><li><b>Port</b>: which program on that computer the packet is for.</li><li><b>Switch</b>: a box that connects devices and forwards packets between them.</li><li><b>Router / gateway</b>: forwards packets between different networks.</li><li><b>Link</b>: the cable or connection between two devices. Its speed is measured in <b>Mbps</b> (megabits per second).</li></ul>"
  },
  {
    id: "speed",
    title: "Bandwidth, latency, throughput and queues",
    plain: "Bandwidth is how much data a link can carry per second. Latency is how long one message takes to get there and back. Throughput is how much actually got through. When too much data arrives at once, it waits in a queue.",
    analogy: "A road: bandwidth is the number of lanes, latency is the travel time, throughput is how many cars actually arrived, and a queue is the traffic jam at a narrow bridge.",
    detail: "<p><b>RTT</b> (round-trip time) is the time for a message to go and come back. <b>p95</b> means 'the slowest 5% were at least this slow'. It describes the bad cases, not the average. <b>Congestion</b> means more traffic wants a link than it can carry.</p>"
  },
  {
    id: "distributed",
    title: "Distributed systems",
    plain: "A distributed system is a group of computers working together as if they were one, so that if one breaks, the others keep going.",
    analogy: "A bank with several branches that must all agree on your balance, even when one branch's phone line goes dead.",
    detail: "<p>The hard parts: computers can crash, messages can be slow or lost, and you often can't tell whether another computer is dead or just slow. <b>Replication</b> means keeping copies of the same data on several computers. <b>Fault tolerance</b> means the system keeps working despite some failures.</p>"
  },
  {
    id: "concurrency",
    title: "Concurrency, race conditions and locks",
    plain: "Concurrency means several things happening at the same time. A race condition is a bug where the result depends on who gets there first. A lock lets only one thing at a time touch something.",
    analogy: "Two people look at the last cinema seat on two different phones, both see 'free', and both pay. A lock is the cashier saying 'one at a time please', so the second person sees 'sold'.",
    detail: "<p>In the Go language a lock is called a <b>mutex</b> (mutual exclusion). A <b>goroutine</b> is Go's lightweight way of running something in the background at the same time as other work.</p>"
  },
  {
    id: "ml",
    title: "Machine learning models",
    plain: "A machine-learning model is a formula the computer works out by itself from examples, instead of a person writing the rules by hand.",
    analogy: "Show a child 1,000 photos labelled 'cat' or 'dog' and they learn to tell them apart. The photos are the training data, the labels are the answers, and the child's learned sense is the model.",
    detail: "<ul><li><b>Features</b>: the inputs you give the model, like rainfall or GPS speed.</li><li><b>Label</b>: the correct answer in each training example.</li><li><b>Training</b>: the model adjusting itself to match the labels.</li><li><b>Classification</b>: predicting a category (fraud or not). <b>Regression</b>: predicting a number (a price).</li><li><b>Decision tree</b>: a flowchart of yes/no questions. <b>Gradient boosting</b> and <b>XGBoost</b> build hundreds of small trees, each fixing the previous ones' mistakes.</li><li><b>Synthetic data</b>: made-up examples generated by code, not collected from the real world.</li><li><b>AUC</b>: a score from 0.5 (guessing) to 1.0 (perfect) for how well a model separates two classes.</li></ul>"
  },
  {
    id: "services",
    title: "Services, containers and webhooks",
    plain: "Big applications are often split into several small programs (services) that talk over the network. Docker packs each one with everything it needs into a 'container', so it runs the same anywhere.",
    analogy: "Instead of one chef doing everything, a kitchen has stations: grill, salad, dessert. Each station is a service. Docker is the standard kitchen cart that lets you wheel a station into any kitchen.",
    detail: "<p><b>Docker Compose</b> starts several containers together with one command. A <b>webhook</b> is when another company's server calls <i>your</i> server to tell you something happened, for example 'payment received'. A <b>cron job</b> is a task scheduled to run automatically, like 'every 30 minutes'.</p>"
  },
  {
    id: "security",
    title: "Logins, tokens and keys",
    plain: "Authentication is proving who you are. Authorization is what you're allowed to do. After you log in, the server gives you a token, a signed pass you show on every request.",
    analogy: "At a concert, showing your ID at the gate is authentication. The wristband they give you is the token. The VIP colour on the wristband is authorization.",
    detail: "<p><b>OTP</b>: a one-time password, like the 6-digit code sent by email. <b>JWT</b>: a common token format the server can check without looking anything up. <b>HMAC signature</b>: a code computed from a message and a shared secret, proving the message wasn't faked or changed. <b>Spoofing</b>: pretending to be someone else, for example using another device's address.</p>"
  }
];
