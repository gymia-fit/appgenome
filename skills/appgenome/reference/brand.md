# Brand JSON

The prompt the library ships for turning a logo (and a photo) into brand JSON:

```text
You are measuring a brand for a design engine. I will attach the business's logo and one photo of the place (or describe them).

Reply with ONE JSON object and nothing else. Schema:

{
  "name": string, the business name as written in the logo (max 30 characters),
  "tagline": string, optional, a short line in the brand's voice (max 80 characters),
  "primary": string, the brand's main colour as a 6-digit hex like "#2f6fdb", taken from the logo,
  "scheme": "light" | "dark" | null, null unless the brand is clearly one of them,
  "vector": {
    "energy": number 0..1, intensity, speed, power (0 = gentle, 1 = explosive),
    "calm": number 0..1, quiet, restful, unhurried (0 = loud, 1 = serene),
    "warmth": number 0..1, warm, human colours and tone (0 = cool, clinical, 1 = warm, friendly),
    "minimalism": number 0..1, how little is on show (0 = busy, 1 = spare),
    "density": number 0..1, how much information at once (0 = airy, 1 = packed with numbers),
    "community": number 0..1, how social the brand is (0 = solo, 1 = all about the group),
    "premium": number 0..1, price and polish (0 = budget, everyday, 1 = luxury),
    "playfulness": number 0..1, humour and fun (0 = serious, 1 = playful)
  },
  "profile": "bigbox" | "boutique" | "crossfit" | "pt" | "yoga" | null, the kind of business (bigbox = Big gym, boutique = Class studio, crossfit = CrossFit box, pt = Personal training, yoga = Yoga / pilates),
  "features": { "body": boolean, "checkin": boolean, "classes": boolean, "coach": boolean, "community": boolean, "nutrition": boolean, "shop": boolean, "wearables": boolean }, which of these the business offers,
  "platforms": optional, any of ["ios", "android", "web"], where the app ships,
  "secondary": optional, a second brand colour as a 6-digit hex, only if the logo clearly has one,
  "font": optional, one of "forge" | "editorial" | "rounded" | "plain" | "technical" | "geometric" | "luxe" | "athletic", only if the logo's lettering clearly matches one,
  "locale": optional, the brand's language tag like "en" or "ar-EG", from the words you see,
  "accessibility": optional, { "contrast": "AA" | "AAA", "minText": 12..16 }, only if asked for,
  "voice": optional, one of "hype" | "calm" | "coach" | "friendly", how the brand talks
}

Rules: judge the vector from what you see (shapes, colours, type, the photo's mood), not from the business type. Use two decimals. Leave out features you cannot know. No comments, no code fences.
```
