import type { Lesson } from "./lessons";

/**
 * Options Pricing, Lesson 12 (added 2026-11-29). The homepage's Monte Carlo
 * picture promises "You'll code this"; this is where you do. Kept in its own
 * file so lessons.ts doesn't grow further; the type import is erased at build,
 * so there is no runtime cycle with lessons.ts.
 */
export const MONTE_CARLO_LESSON: Lesson = {
  id: "12",
  title: "Monte Carlo Pricing",
  subtitle: "Price an option by simulating the future thousands of times",
  duration: "16 min",
  deskBriefing:
    "A client wants a price on an option that pays on the year's average stock price. There's no formula for that one. Build a Monte Carlo pricer, prove it matches Black-Scholes on a plain call, and then we can trust it on the exotic.",
  prereqs: {
    summary: "Builds on Black-Scholes (Lesson 3) and binomial trees (Lesson 10). You need averages and the idea of a random draw; the statistics is explained as it comes up.",
    resources: [
      { label: "Khan Academy — The normal distribution", url: "https://www.khanacademy.org/math/statistics-probability/modeling-distributions-of-data/normal-distributions-library/v/introduction-to-the-normal-distribution" },
    ],
  },
  content: `
<h2>Pricing by Averaging</h2>
<p>Every pricing model in this track rests on one idea from Lesson 3: under risk-neutral pricing, an option is worth its <strong>expected payoff, discounted back to today</strong> at the risk-free rate.</p>
<blockquote>V = e<sup>−rT</sup> · E[ payoff(S<sub>T</sub>) ]</blockquote>
<p>Black-Scholes computes that expectation exactly, with calculus, for one particular payoff. The binomial tree computes it by walking a lattice of up and down moves. Monte Carlo does the most direct thing possible: it <strong>simulates</strong> thousands of possible values of S<sub>T</sub>, works out the payoff in each one, and takes the average. If you can simulate the stock and write down the payoff, you can price the option.</p>
<div class="lesson-callout">
  <span class="lesson-callout-label">The whole method in one line</span>
  <p>Price ≈ e<sup>−rT</sup> × (average of the payoff across many simulated futures). Everything else in this lesson is about doing that average well.</p>
</div>

<h2>Simulating a Stock Price</h2>
<p>Black-Scholes models the stock with geometric Brownian motion. You don't need the stochastic calculus to use its answer: given a standard normal random number z (mean 0, standard deviation 1), the price at time T is</p>
<blockquote>S<sub>T</sub> = S · exp( (r − σ²/2)·T + σ·√T·z )</blockquote>
<p>Each part has a job:</p>
<ul>
  <li><strong>σ·√T·z</strong> is the randomness. Uncertainty grows with the square root of time, which is why a one-year option isn't twelve times as uncertain as a one-month option, only about √12 ≈ 3.5 times.</li>
  <li><strong>r</strong>, not the stock's real expected return, is the drift. That is risk-neutral pricing again: the hedging argument behind Black-Scholes removes the real growth rate from the price, so you simulate as if every asset earned the risk-free rate.</li>
  <li><strong>−σ²/2</strong> is a correction. The exponential of a normal variable is skewed upwards, and subtracting σ²/2 makes the average of S<sub>T</sub> come out at exactly S·e<sup>rT</sup>, as risk-neutral pricing requires.</li>
</ul>
<p>Because z can be any real number, S<sub>T</sub> is always positive, and its distribution has the long right tail you see in the histogram on StrikeLab's homepage.</p>

<h2>How Many Paths Is Enough?</h2>
<p>An average of random numbers is itself random. Price the same call twice with different random draws and you get two slightly different answers. How far off you are is measured by the <strong>standard error</strong>:</p>
<blockquote>standard error ≈ e<sup>−rT</sup> · (standard deviation of the payoffs) / √n</blockquote>
<p>The √n is the catch. To halve your error you need four times as many paths; to get one more decimal place you need a hundred times as many. For an at-the-money one-year call on a $100 stock with 20% volatility and a 4% rate, the payoffs have a standard deviation of about $15, so:</p>
<ul>
  <li>1,000 paths: error around ±$0.46</li>
  <li>100,000 paths: error around ±$0.046</li>
</ul>
<p>Desks fight this with variance-reduction tricks. The simplest is <strong>antithetic variates</strong>: for every draw z, also use −z. The two paths move in opposite directions, so much of the noise cancels and the average settles down faster for the same amount of work.</p>

<h2>When Monte Carlo Wins</h2>
<p>For a plain European call, Monte Carlo is slower and noisier than the Black-Scholes formula, so nobody uses it there except to test the code. Its strength is everything the formula can't handle:</p>
<ul>
  <li><strong>Path-dependent payoffs.</strong> An Asian option pays on the average price over the year. Simulate the whole path in small steps, average it, apply the payoff. A closed form for the arithmetic average doesn't exist.</li>
  <li><strong>Many assets at once.</strong> A basket option on five stocks needs a five-dimensional integral. Trees and grids explode in size as dimensions grow; Monte Carlo just draws five correlated numbers per step.</li>
  <li><strong>Any model you can simulate.</strong> Jumps, changing volatility, interest rates that move: if you can write the simulation, you get a price.</li>
</ul>
<p>Its weak spot is the American option from Lesson 10. To decide whether to exercise early at some point on a path, you need to know what holding on is worth, which depends on the paths that haven't happened yet. Methods exist for this (regression-based ones, mostly) but they are a big step up in complexity, which is why trees are still the everyday tool for American options.</p>

<h2>Testing a Pricer You Can't See Inside</h2>
<p>Here is the professional habit this lesson is really about. Before you trust a Monte Carlo pricer on an exotic option, run it on a case where you know the answer. Price a plain call, compare it with Black-Scholes, and check the gap is inside a few standard errors. Then set volatility to zero, where the future is certain and the answer is simple arithmetic. If both checks pass, the simulation, the payoff and the discounting are probably right, and you can point the same code at the option that has no formula. The tests in the exercise below do exactly this.</p>
`,
  exercise: {
    prompt: "Implement `simulate_terminal` (one simulated price at time T) and `mc_call_price` (a Monte Carlo price for a European call). The tests check your pricer against Black-Scholes and against a zero-volatility case you can work out by hand.",
    starterCode: `import math
import random

def simulate_terminal(S, T, r, sigma, z):
    """
    One simulated stock price at time T, given a standard normal draw z:
        S_T = S * exp((r - sigma**2 / 2) * T + sigma * sqrt(T) * z)
    """
    # YOUR CODE HERE
    pass

def mc_call_price(S, K, T, r, sigma, n_paths, seed=0):
    """
    Monte Carlo price of a European call.
    1. Make a generator: rng = random.Random(seed)
    2. For each path: z = rng.gauss(0, 1), then simulate S_T
    3. Average the payoffs max(S_T - K, 0)
    4. Discount the average by exp(-r * T)
    """
    # YOUR CODE HERE
    pass
`,
    solution: `import math
import random

def simulate_terminal(S, T, r, sigma, z):
    return S * math.exp((r - sigma ** 2 / 2) * T + sigma * math.sqrt(T) * z)

def mc_call_price(S, K, T, r, sigma, n_paths, seed=0):
    rng = random.Random(seed)
    total = 0.0
    for _ in range(n_paths):
        s_t = simulate_terminal(S, T, r, sigma, rng.gauss(0, 1))
        total += max(s_t - K, 0.0)
    return math.exp(-r * T) * total / n_paths
`,
    testFn: `
import math

def _bs_call(S, K, T, r, sigma):
    d1 = (math.log(S / K) + (r + sigma ** 2 / 2) * T) / (sigma * math.sqrt(T))
    d2 = d1 - sigma * math.sqrt(T)
    N = lambda x: 0.5 * (1 + math.erf(x / math.sqrt(2)))
    return S * N(d1) - K * math.exp(-r * T) * N(d2)

# One simulated price: z = 0 is the risk-neutral drift with the -sigma^2/2 correction
st0 = simulate_terminal(100, 1.0, 0.05, 0.20, 0.0)
assert abs(st0 - 100 * math.exp(0.03)) < 1e-9, f"z=0 should give 100*e^0.03: {st0}"

# A positive draw raises the price, a negative one lowers it
assert simulate_terminal(100, 1.0, 0.05, 0.20, 1.0) > st0, "z=1 should be above z=0"
assert simulate_terminal(100, 1.0, 0.05, 0.20, -1.0) < st0, "z=-1 should be below z=0"

# Same seed, same answer: the pricer is reproducible
a = mc_call_price(100, 100, 1.0, 0.05, 0.20, 2000, seed=7)
b = mc_call_price(100, 100, 1.0, 0.05, 0.20, 2000, seed=7)
assert a == b, "The same seed should give the same price"

# Zero volatility: the future is certain, so the call is worth S - K*e^(-rT)
flat = mc_call_price(100, 90, 1.0, 0.05, 0.0, 100, seed=1)
assert abs(flat - (100 - 90 * math.exp(-0.05))) < 1e-9, f"Zero-vol call should be 14.389: {flat:.4f}"

# Against Black-Scholes: 50,000 paths should land within about 4 standard errors
mc = mc_call_price(100, 100, 1.0, 0.05, 0.20, 50000, seed=42)
bs = _bs_call(100, 100, 1.0, 0.05, 0.20)
assert abs(mc - bs) < 0.3, f"Monte Carlo {mc:.3f} is too far from Black-Scholes {bs:.3f}"

# A far out-of-the-money call is worth almost nothing
assert mc_call_price(100, 300, 1.0, 0.05, 0.20, 5000, seed=3) < 0.01, "A 300-strike call should be nearly worthless"

print("Tests passed!")
`,
  },
};
