# Pipwing

Can a neural network fly through moving gates and dodge fireballs without training? In this little game, yes. An LLM wrote the **123 weights and biases** from the game physics. The pilot makes 60 decisions per simulated second, entirely in your browser.

![Pipwing flying through moving stone gates, with a neural network diagram and a slow-motion fireball dodge](assets/demo.webp)

## Try it

Download the project and open `index.html` in a browser. No install, server, or API key needed. **AI Pilot** starts automatically. Open **Weights** to inspect every neuron.

Choose **Manual** to play. Tap the game, press Space, or press ↑ to flap. Press P to pause or R to restart. Shots from behind have a warning. Shots from the front don't.

## From prompt to pilot

**The original prompt:**

> create a web based flappy birds in 8 bit graphics that is playable by an AI model. you should create the model by predicting the weights. should be pretty simple - no sound, just playability to show you can predict weights out of the box.

The first pilot used a single neuron. That worked on fixed gates. With moving gaps and fireballs, an early version relied on separate dodge logic and sometimes changed direction halfway through a dodge.

> again - the goal is to play the game using a deep neural network which you predict the weights without training it

The pilot now uses a `7 → 6 → 6 → 4 → 1` network for every flap. The three middle layers use ReLU, which simply replaces negative numbers with zero. The last neuron outputs a score: **flap at zero or above, otherwise coast**.

**Where does the final bias of −14 come from?** One flap lifts the bird about 19 pixels. To center the arc in a steady gap, start about 9 pixels below its center. At a downward speed of 2 pixels per tick, looking 2.5 ticks ahead adds another 5 pixels. That gives a projected threshold of 14. Subtracting 14 turns that threshold into a comparison with zero.

> now lets add random fire balls from the front without giving a head start visually.

The weights stayed fixed. The game mirrors the horizontal position of a front shot around the bird, so a shot approaching from either direction looks the same to the network. It gets no advance signal for front shots.

Follow one decision in [flight.js](flight.js): `pilotInputs` collects the bird's height and vertical speed, the gap's height, vertical speed and resting height, and the fireball's two coordinates. `predict` applies the matrices in [weights.js](weights.js). `fly` passes the decision to the same physics that handles manual play.

## Reproduce the result

Run `node --test flight.test.js` with Node.js 22 or newer. `bun run verify` also checks the browser scripts for syntax errors.

The [test](flight.test.js) stops each flight after 1,000 gates. Across ten seeded courses and one alternating between extremes, the pilot cleared **11,000 gates**, dodged **9,291 fireballs**, and had **zero crashes**. This is a test of an engineered policy with known physics and direct state inputs, not a claim that it can learn from pixels or beat every possible course.

[Watch the explainer](Pipwing.mp4) · [Looping version](Pipwing-loop.mp4) · [Jersey 10 font license](OFL.txt)
