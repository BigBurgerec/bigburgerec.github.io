/* Carta de Big Burger (generado desde clientes/big-burger/cliente.json). Precios en centavos. desc = null → ingredientes sin confirmar. */
window.MENU = {
  "categorias": [
    {
      "id": "especiales",
      "antes": "De la casa",
      "nombre": "Especiales",
      "extras": true,
      "items": [
        {
          "id": "roasted-beef",
          "nombre": "Roasted Beef",
          "precio": 1000,
          "lema": "Combo Full Premium",
          "desc": "Roast beef, Pan ciabatta, Holandés ×2, Tocino, Labneh ×2, Salsa de la casa ×2, Lechuga, Tomate",
          "ingredientes": [
            {
              "n": "Roast beef",
              "fijo": true
            },
            {
              "n": "Pan ciabatta",
              "fijo": true
            },
            {
              "n": "Holandés",
              "x": 2
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Labneh",
              "x": 2
            },
            {
              "n": "Salsa de la casa",
              "x": 2
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            }
          ],
          "combo": "Combo Full Premium: incluye Jamaica 500 ml y papitas chips",
          "foto": {
            "src": "assets/menu-roasted-beef.webp",
            "alt": "Roasted Beef en pan ciabatta",
            "w": 280,
            "h": 280
          }
        },
        {
          "id": "pulled-pork",
          "nombre": "Pulled Pork",
          "precio": 1000,
          "lema": "Combo Full Premium",
          "desc": "Pulled pork, Pan ciabatta, Holandés, Tocino, Labneh, Salsa de la casa, Lechuga, Tomate",
          "ingredientes": [
            {
              "n": "Pulled pork",
              "fijo": true
            },
            {
              "n": "Pan ciabatta",
              "fijo": true
            },
            {
              "n": "Holandés"
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Labneh"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            }
          ],
          "combo": "Combo Full Premium: incluye Jamaica 500 ml y papitas chips",
          "foto": {
            "src": "assets/menu-pulled-pork.webp",
            "alt": "Pulled Pork en pan ciabatta",
            "w": 280,
            "h": 280
          }
        },
        {
          "id": "big-gold",
          "nombre": "BIG GOLD",
          "precio": 1000,
          "lema": "Combo Full Premium",
          "desc": "Carne 140 g, Pan de papa, Pulled pork, Holandés, Labneh, Tocino, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Pulled pork",
              "fijo": true
            },
            {
              "n": "Holandés"
            },
            {
              "n": "Labneh"
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble",
          "combo": "Combo Full Premium: incluye Jamaica 500 ml y papitas chips"
        },
        {
          "id": "portobello",
          "nombre": "Portobello",
          "precio": 750,
          "lema": "Especial de la casa",
          "desc": "Carne 140 g, Pan de papa, Portobello, Tocino, Cheddar, Labneh, Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Portobello"
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Cheddar"
            },
            {
              "n": "Labneh"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble",
          "foto": {
            "src": "assets/menu-portobello.webp",
            "alt": "Portobello con champiñón, tocino y labneh",
            "w": 280,
            "h": 280
          }
        }
      ]
    },
    {
      "id": "hamburguesas",
      "antes": "Carne 140 g en pan de papa",
      "nombre": "Hamburguesas",
      "extras": true,
      "items": [
        {
          "id": "americana",
          "nombre": "Americana",
          "precio": 500,
          "lema": null,
          "desc": "Cheddar, Tocino, Cebolla, Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Cheddar"
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Cebolla"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble",
          "foto": {
            "src": "assets/menu-americana.webp",
            "alt": "Americana con tocino, cheddar y cebolla",
            "w": 280,
            "h": 280
          }
        },
        {
          "id": "tocino-lovers",
          "nombre": "Tocino Lovers",
          "precio": 700,
          "lema": null,
          "desc": "Tocino ×4, Cheddar, Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Tocino",
              "x": 4
            },
            {
              "n": "Cheddar"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble"
        },
        {
          "id": "big-maple",
          "nombre": "Big Maple",
          "precio": 600,
          "lema": null,
          "desc": "Tocino, Cheddar, Maple, Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Cheddar"
            },
            {
              "n": "Maple"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble"
        },
        {
          "id": "hawaiian",
          "nombre": "Hawaiian",
          "precio": 550,
          "lema": null,
          "desc": "Piña, Tocino, Cheddar, Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Piña"
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Cheddar"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble"
        },
        {
          "id": "bacon-cheese",
          "nombre": "Bacon & Cheese",
          "precio": 450,
          "lema": null,
          "desc": "Tocino, Cheddar, Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Cheddar"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble"
        },
        {
          "id": "bacon",
          "nombre": "Bacon",
          "precio": 400,
          "lema": null,
          "desc": "Tocino, Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Tocino"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble"
        },
        {
          "id": "cheddar",
          "nombre": "Cheddar",
          "precio": 350,
          "lema": null,
          "desc": "Cheddar, Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Cheddar"
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble"
        },
        {
          "id": "clasica",
          "nombre": "Clásica",
          "precio": 300,
          "lema": null,
          "desc": "Lechuga, Tomate, Salsa de la casa, Salsa de tomate",
          "ingredientes": [
            {
              "n": "Carne 140 g",
              "fijo": true
            },
            {
              "n": "Pan de papa",
              "fijo": true
            },
            {
              "n": "Lechuga"
            },
            {
              "n": "Tomate"
            },
            {
              "n": "Salsa de la casa"
            },
            {
              "n": "Salsa de tomate"
            }
          ],
          "mejora": "up-doble"
        }
      ]
    },
    {
      "id": "bebidas",
      "antes": "Para tomar",
      "nombre": "Bebidas",
      "extras": false,
      "items": [
        {
          "id": "jamaica-500",
          "nombre": "Jamaica 500 ml",
          "precio": 175,
          "lema": null,
          "desc": null
        },
        {
          "id": "jamaica-1l",
          "nombre": "Jamaica 1 litro",
          "precio": 250,
          "lema": null,
          "desc": null
        }
      ]
    }
  ],
  "extras": [
    {
      "id": "x-cheddar",
      "nombre": "Cheddar extra",
      "precio": 100
    },
    {
      "id": "x-holandes",
      "nombre": "Holandés extra",
      "precio": 100
    },
    {
      "id": "x-tocino",
      "nombre": "Tocino extra",
      "precio": 100
    },
    {
      "id": "x-pina",
      "nombre": "Piña extra",
      "precio": 125
    },
    {
      "id": "x-labneh",
      "nombre": "Labneh extra",
      "precio": 200
    },
    {
      "id": "x-portobello",
      "nombre": "Portobello extra",
      "precio": 250
    },
    {
      "id": "up-doble",
      "nombre": "Doble carne premium",
      "precio": 200,
      "mejora": true,
      "desc": "Hazla más grande · 2 carnes · 280 g"
    }
  ],
  "temporada": null,
  "sugerir": {
    "categoria": "bebidas",
    "titulo": "¿Le sumas una bebida?"
  },
  "personalizar": {
    "quitar": "Toca lo que no quieres",
    "fijo": "Va siempre",
    "mejora": "Mejora tu burger",
    "bebida": {
      "titulo": "¿Con bebida?",
      "ninguna": "Sin bebida",
      "opciones": [
        "jamaica-500",
        "jamaica-1l"
      ]
    },
    "boton": "Agregar al pedido",
    "guardar": "Guardar cambios",
    "extras_titulo": "Agrega extras"
  },
  "saltos": true,
  "fotos_mini": true
};
