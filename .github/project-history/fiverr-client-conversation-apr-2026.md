# Fiverr Client Conversation Archive — Cincy Shirts

This file stores the conversation context provided by the client/merchant and freelancer for project traceability and scope alignment.

## Raw conversation transcript

```text
C
cincyshirts

PROMOTED

Apr 08, 1:33 AM
Hey Enis!
I own www.cincyShirts.com.
We would like to change all of the products on our site to offer many more garment and color options. we currently offer unisex shirts and hooded sweatshirts on various products, but we want to offer the same garments on every product. Tees, hoodys, crewnecks, ladies tees, long sleeves, youth, comfort colors, etc.

We would like to add different brands at different price points as well. I am interested to learn if this is something you can help us with.

thanks

This message relates to:

Related item image
I will build advanced shopify product and variant systems

E
Profile Image
Me

Apr 08, 1:38 AM
Hey! Yeah, I can definitely help with that.
So basically you want the same set of garment types (tees, hoodies, ladies, youth, Comfort Colors, etc.) across every product, with different brands and price points makes total sense.
Just a couple quick questions so I know the best way to approach it:
- How many products are we talking about?
- Do you already have a final list of the styles/brands you want to offer?
Let me know and we'll get it rolling.
Thanks,
Enis

C
cincyshirts

Apr 08, 3:15 PM
I can get everything laid out exactly how we want it. The hard part will be to figure out which designs can be on multiple colors, as those wont always be the same. maybe we only offer 1 color. I also would like to figure out a way to create product mock ups for all variants, but that may also be down the road. we are looking at approx 5,000 products on Cincy Shirts ( guessing). 3000 on Old School shirts (www.oldschoolshirts.com ) and 1,000 on In The Clutch. www.intheclutch.com. I also tried to see the logic work flow through chat gpt, and it was over my head. I'm not sure if you will take this approach with metafields and tables or if you simply work through a spreadsheet, but I figured I'd share. https://chatgpt.com/s/t_69c6fbd967208191a3bdefae927fef06

E
Profile Image
Me

Apr 09, 1:33 AM
Got it, at that scale (9k+ products), this needs to be built as a system, not handled manually.
I’d set up a centralized structure where:
* All garment types + brands are standardized
* Pricing is mapped per brand
* Colors can be controlled per design (so not all products need the same ones)
This keeps everything scalable and easy to manage long-term. Mockups can be handled later as a second phase
Quick questions:
Are all 3 stores on Shopify? And are you using any print-on-demand or fully in-house?
Enis

C
cincyshirts

Apr 09, 4:04 AM
Awesome. All three stores are on shopify and print on demand. We are outsourcing our production starting next week. they dont have any specific variant sku details or anything that this would affect. ( that's why I want to do this actually, because they offer so many garments.). Do you have a ballpark figure for this work? I'll get the garment details hashed out tomorrow. Garments, colors available, sizes of each and pricing. Do you have a spreadsheet template or format you'd like for me to provide that information?

E
Profile Image
Me

Apr 09, 10:10 AM
Hey
At your scale (9k+ products), this needs to be a system with bulk automation, not manual work.
Ballpark is around $1.2k–$2k depending on how advanced the variant logic and automation go.
For the spreadsheet, just include garment type, brand, colors, sizes, cost/price, and optionally which designs are limited to specific colors.
Send that over and I’ll lock scope and timeline

C
cincyshirts

Apr 09, 10:33 PM
Here is the garment spreadsheet. https://docs.google.com/spreadsheets/d/1Nh3yAfVGSQOHAEJM_8dCIym-rk5bCZGb6XYVibwn3GE/edit?usp=sharing

C
cincyshirts

Apr 09, 10:36 PM
I have fleece options separated from T shirts. we should be able to pair garments of the same color together pretty easy. but the other part will be a challenge, but I think single color options should be fine for 1.0.

E
Profile Image
Me

Apr 11, 1:00 AM
Hey! First off, really sorry for the delayed reply , things got a bit packed on my end 🙏

I just reviewed what you sent, and honestly this is a solid direction. The way you’ve separated fleece vs t-shirts and are thinking about color pairing already makes the system much easier to structure.

Starting with single color options for v1 is actually a smart move, it keeps things clean while we validate the structure, and we can expand into multi-color logic + mockups in phase 2.

Next step from my side:
I can map this into a clear system plan + execution flow (how data → Shopify variants → storefront behaves), then we lock scope + timeline and start rollout.

If you're good with that, I can also break down how the rollout would happen across the 3 stores so it’s smooth and doesn’t disrupt anything live.

Let me know 👍

C
cincyshirts

Apr 11, 3:22 PM
sounds good. something else I was thinking, is we need to establish a new sku naming system, so we have unique skus. each of these designs will also have an art file name which we need to include in the sku as well. Ex. on Cincy Shirts. our art files start with "CN". so the art would be CN####. we have these art file names in a spreadsheet next to the product title on sheet 1, and the current sku. in sheet 2. https://docs.google.com/spreadsheets/d/1FOTlS_EjSgcrJcy12DT_36kcwG4-r98tQkiWiyn12I8/edit?usp=sharing. I think placing these art file names in each sku would be helpful so we can quickly locate it.

E
Profile Image
Me

Apr 11, 3:48 PM
Including the art file (CN####) inside the SKU will make everything much easier to track across production, fulfillment, and support. At your scale, that kind of structure is not optional, it’s necessary.
What I’d suggest is we standardize a SKU format like:
CN####–GARMENT–BRAND–COLOR–SIZE
So for example:
CN1023–TEE–CC–BLACK–L
This way:
– CN#### ties directly to your design/art file
– garment + brand keeps production clear
– color + size handles variants cleanly
– everything stays unique and readable

I can map this directly into the system so SKUs are generated automatically from your spreadsheet when we push into Shopify, no manual work needed.
Next step, I’ll take both spreadsheets and define:
– final SKU structure
– data mapping (spreadsheet → Shopify variants)
– rollout plan across all 3 stores

Edited

C
cincyshirts

Apr 11, 4:01 PM
awesome!

E
Profile Image
Me

Apr 12, 10:27 AM
Can we start

C
cincyshirts

Apr 13, 3:13 AM
Yes, lets get it this going. Do you need collaborator access?

C
cincyshirts

Apr 13, 3:45 AM
and do you have a sandbox we can test this in before deploying?

E
Profile Image
Me

Apr 13, 1:05 PM
Replied

cincyshirts

Apr 13, 3:13 AM

Yes, lets get it this going. Do you need collaborator access?

Yes

E
Profile Image
Me

Apr 13, 1:06 PM
Replied

cincyshirts

Apr 13, 3:45 AM

and do you have a sandbox we can test this in before deploying?

Of course we do locally right then after confirmation by your side we put that in production

C
cincyshirts

Apr 13, 3:40 PM
can you send a collaborator request to Cincyshirts.com, OldSchoolShirts.com. and InTheClutch.com. ?

C
cincyshirts

Apr 14, 10:27 PM
Let me know what you need from us to get rolling

C
cincyshirts

Apr 16, 1:46 PM
Are you still interested in this project? I can find someone else on here if not.

E
Profile Image
Me

Apr 16, 1:47 PM
Yes , just give me at least 30 min 50 i am going home from a long trip and when i arrive i sent code there

E
Profile Image
Me

Apr 16, 1:47 PM
Is that okay

C
cincyshirts

Apr 16, 1:48 PM
Ok cool.

C
cincyshirts

Apr 16, 1:49 PM
thanks for the update

E
Profile Image
Me

Apr 16, 2:53 PM
Can you check email or Shopify for notify of codes ?

C
cincyshirts

Apr 16, 2:53 PM
yep

C
cincyshirts

Apr 16, 2:53 PM
it usually texts me. phone ending in 3946

E
Profile Image
Me

Apr 16, 2:56 PM
1 File

image.png

(64.51 kB)

C
cincyshirts

Apr 16, 3:05 PM
1 second. let me look

C
cincyshirts

Apr 16, 3:06 PM
2878

E
Profile Image
Me

Apr 16, 3:06 PM
1 File

image.png

(12.69 kB)

C
cincyshirts

Apr 16, 3:30 PM
accepted

C
cincyshirts

Apr 20, 4:08 PM
let me know if there are any updates on your end

C
cincyshirts

Apr 21, 4:23 PM
Making progress?

C
cincyshirts

Apr 22, 1:29 PM
Let me know if you are still interested in this project or if there's anything I can help you with to get this going

E
Profile Image
Me

Apr 22, 5:52 PM
I’m interested in the project. However, as you know, I can start by working on things locally first and prepare the initial setup. Since no order has been started yet on Fiverr, I’m unable to proceed with the full development until the order is officially in place.

Also, if possible, please provide access to your Shopify development domain (e.g., example.myshopify.com), as I’ll need that to properly review and begin setting things up.

image.png

(92.72 kB)

C
cincyshirts

Apr 22, 7:06 PM
I added the extra permissions. Do you need to send me a custom order? or do you have a standard package I can purchase on fiverr?

C
cincyshirts

Apr 22, 7:07 PM
cincyshirts.myshopify.com

E
Profile Image
Me

Apr 22, 7:36 PM
Perfect, I got access to cincyshirts.myshopify.com
For this, a custom order is the right approach since it’s a full system build.
For Phase 1 (Cincy Shirts only), the cost would be $1,700, covering the full setup, SKU structure, variant system, and implementation/testing.
Once that’s done and confirmed, we can roll it out to the other stores much faster and at a lower cost per store.
Let me know and I’ll send the custom offer over.

image.png

(33.14 kB)

C
cincyshirts

Apr 22, 7:53 PM
ok that sounds good

E
Profile Image
Me

Apr 22, 8:30 PM
Here's your custom offer

$1,700
I will build advanced shopify product and variant systems
Phase 1 focuses on building a structured, scalable system to standardize garment types, brands, pricing, and variants across your catalog. Given the volume, this will be implemented as a centralized system rather than manual setup, ensuring long-term maintainability and efficiency.

I will design a unified product structure supporting multiple garment types such as tees, hoodies, crewnecks, ladies, and youth, along with multiple brands at different price points and controlled variant logic for colors and sizes. This ensures consistency while allowing flexibility where certain designs require limited color options.

A key part of this setup is a standardized SKU architecture that includes your CN#### art references combined with garment, brand, color, and size. This will generate unique, readable, and production-ready SKUs, improving tracking across production and operations.

Your spreadsheet data will be mapped into Shopify through a structured system, transforming garments, pricing, sizes, and color availability into scalable variant generation logic, eliminating manual work.

Implementation will be completed and tested on Cincy Shirts first to validate the system before rolling it out to the other stores.

This phase includes system architecture, SKU structure, data mapping, variant logic, implementation, and testing, creating a strong foundation ready for future enhancements and efficient expansion.

Read less
Your offer includes

7 Days Delivery

Content upload

Plugins/extensions installation

E-commerce functionality

View order
E
Profile Image
Me

Apr 22, 9:06 PM
Just wanted to follow up here.
The offer is ready on my side, so once you're good we can start right away

C
cincyshirts

Apr 22, 9:16 PM
done
```

## Notes

- This transcript is archived for planning continuity and scope provenance.
- Access-gated links in the conversation (Google Sheets) require authenticated access.
- Sensitive one-time security-code moments are retained because they were provided in the requested raw text archive.
