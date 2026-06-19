Build a prototype for a cooking knowledge graph application.

The goal is to create a "Wikipedia for cooking" — a cooking encyclopedia where recipes are not just ingredient lists and instructions. Recipes should be connected to concepts, ingredients, techniques, and cooking principles.

The important idea:

A recipe should explain:

- what makes this dish this dish (identity)
- what the cook is trying to achieve (goals)
- how different ingredients and techniques achieve those goals

Do NOT build a normal recipe website.

Avoid:
"Add parmesan"

Prefer:
"Increase umami"
Then show possible ways to achieve that.

Parmesan is only one possible solution, unless it is a defining ingredient.

---

## Technology

Choose the database and stack.

Prefer a technology that supports relationships and exploration.

A graph database is acceptable, but a relational database is also fine if the relationship model is well designed.

Create a runnable local application.

---

# Data model

Create these main entities:

## Recipe

A recipe is a collection of:

- defining ingredients
- supporting ingredients
- cooking goals
- techniques
- variations

Example:

Recipe:
Spaghetti Bolognese

Defining ingredients:
These define the identity of the dish.

Examples:

- spaghetti
- beef ragù
- tomato
- onion
- carrot
- celery

Supporting ingredients:
These can improve or adjust the dish.

Examples:

- garlic
- red wine
- parmesan
- tomato paste

Cooking goals:
What the cook is trying to achieve.

Examples:

- umami
- richness
- acidity balance
- sweetness
- depth

Techniques:
Examples:

- browning
- sautéing
- slow simmering
- reduction

---

# Ingredient

Ingredients should not only have flavor tags.

They should have:

- role
- contribution
- relationships

Example:

Ingredient:
Parmesan

Properties:

- salty
- aged
- dairy

Contributes to:

- umami
- saltiness
- richness

Commonly used in:

- carbonara
- bolognese

---

# Cooking Concept

Concepts represent cooking knowledge.

Examples:

## Umami

Description:
Savory depth, often associated with glutamates.

Common sources:

Animal:

- parmesan
- meat stock
- anchovy

Vegetable:

- mushrooms
- tomato paste

Fermented:

- soy sauce
- miso

Used when:
A dish tastes flat or lacks depth.

---

## Acidity balance

Description:
Acidity creates brightness and balances richness.

Sources:

- tomato
- wine
- vinegar
- lemon

---

## Browning / Maillard reaction

Description:
High heat creates complex roasted flavors.

Used for:

- meat
- vegetables
- sauces

---

# Relationships

Do not only store:

Recipe -> Ingredient

Create meaningful relationships:

Recipe:

- defines identity with ingredient
- uses ingredient
- has goal
- uses technique

Ingredient:

- contributes to concept
- pairs with ingredient
- replaces ingredient

Technique:

- creates effect
- improves concept

Concept:

- solved by ingredients
- solved by techniques

Examples:

Bolognese
  |
  has goal
  |
  Umami
  |
  solved by
  |
  ├── parmesan
  ├── mushrooms
  ├── tomato paste
  └── stock

---

# Seed recipes

Create these two recipes.

---

# Recipe 1: Spaghetti Bolognese

## Identity / defining ingredients

- spaghetti
- beef
- tomato
- onion
- carrot
- celery

## Supporting ingredients

- garlic
- red wine
- parmesan
- tomato paste
- olive oil

## Techniques

- browning meat
- sweating aromatics
- slow simmering
- reducing sauce

## Goals

Umami:
Solutions:

- parmesan
- mushrooms
- stock
- tomato paste

Richness:
Solutions:

- fat
- longer cooking
- meat choice

Acidity balance:
Solutions:

- tomato
- wine
- vinegar

Sweetness:
Solutions:

- caramelized onion
- carrot
- slow cooking

---

# Recipe 2: Carbonara

## Identity / defining ingredients

- spaghetti
- egg
- pecorino cheese
- guanciale
- black pepper

## Supporting ingredients

- pasta water
- salt

## Techniques

- emulsification
- rendering fat
- mixing egg without scrambling

## Goals

Creamy texture:
Solutions:

- egg emulsion
- pasta water
- cheese

Richness:
Solutions:

- rendered fat
- cheese

Salt balance:
Solutions:

- pecorino
- guanciale

---

# UI

Create a simple web UI to explore the knowledge graph.

The purpose is to test the feeling of browsing a cooking encyclopedia.

---

## Home page

Show:

Recipes:

- Spaghetti Bolognese
- Carbonara

Concepts:

- Umami
- Acidity balance
- Browning
- Emulsification

Ingredients:

- Tomato
- Parmesan
- Egg
- Guanciale

---

## Recipe page

Example:

Spaghetti Bolognese

Show:

## What defines this dish?

Defining ingredients:

- beef
- tomato
- soffritto

## What are we trying to achieve?

Goals:

Umami
Richness
Acidity balance

Each goal should be clickable.

Example:

Click:
Umami

Shows:

"Increase umami"

Common solutions in Bolognese:

- parmesan
- mushrooms
- tomato paste
- stock

Do not say:
"Add parmesan"

Say:
"Choose an ingredient or technique that increases umami."

---

## Ingredient page

Example:

Parmesan

Show:

Contributes to:

- umami
- saltiness
- richness

Used in:

- carbonara
- bolognese

Alternatives:

- aged cheese
- nutritional yeast
- other umami sources

---

## Graph visualization

Add a simple graph view.

Example:

Bolognese

connected to:

Ingredients:

- tomato
- beef
- onion

Concepts:

- umami
- richness
- acidity

Techniques:

- browning
- simmering

---

# Important design principles

1. Recipes are not instructions only.
2. Ingredients can define identity or modify a dish.
3. Cooking concepts are first-class objects.
4. The system should explain WHY something is used.
5. Users should learn how to adapt recipes, not only copy them.

The final result should feel like:
Wikipedia + cooking education + a knowledge graph.
