/**
 * The brief questionnaire Wit follows, copied from the old site (lib/chat/questionnaire.md), which
 * named the "Crackwits AI Brief: Question List" doc as its source of truth. A TypeScript module rather
 * than a .md file read at runtime, so it ships inside the standalone server build.
 */
export const QUESTIONNAIRE = `# Crackwits brief questionnaire

Source of truth for review: the "Crackwits AI Brief: Question List" doc. Keep this file in step with it.

## Always asked

Required before a brief can be sent.

| # | Question | Answer |
| --- | --- | --- |
| 1 | What's your full name? | Free text |
| 2 | What's the best email to reach you? | Email |
| 3 | And a phone number, with country code? | Phone |
| 4 | Which services are you interested in? | Market Research, AI Service, Copy Writing, Social Media, Digital Media, SEO & ASO, Production, Development, UI / UX, Branding Strategy, Brand Design (one or more) |

## Which questionnaire to use

| Service on the website | Questionnaire |
| --- | --- |
| Development, UI / UX | Website |
| Brand Design, Branding Strategy | Branding |
| Social Media | Social media |
| Digital Media | Digital media |
| SEO & ASO | SEO |
| Production | Campaigns and production |
| Event management | Events |
| Market Research, AI Service, Copy Writing | No questionnaire: ask only About the business |

## About the business

Asked once per visitor, whatever services they pick.

| Round | Question | Answer choices |
| --- | --- | --- |
| Starter | What's the name of your brand or company? | Free text |
| Starter | Which industry are you in? | Agriculture, Architecture, Automotive, Construction, Cosmetics, Education, Energy, Entertainment, Fashion, Finance, Fitness, Food & beverage, Healthcare, Hospitality, Real estate, Retail, Tech & software, Telecoms, Wellness, Other |
| Starter | What do you most want marketing to achieve? | Raise awareness, Drive traffic, Generate leads, Win and keep customers, Boost engagement, Increase revenue, Improve the brand internally |
| Round 1 | How big is the company? | Start-up, Small business, Medium enterprise, Large enterprise, Conglomerate |
| Round 1 | What type of organisation is it? | Private, Governmental, Federal, NGO, Community-based, Non-profit, Initiative |
| Round 1 | Describe your brand in a few sentences. | Free text |
| Round 1 | What makes you different from competitors? | Free text |
| Round 1 | What's holding the brand back right now? | Weak online awareness, Hard to drive traffic or leads, More competition, Entering a new market, Winning and keeping customers, Falling revenue, No access to data |
| Round 1 | Which opportunities do you want to go after? | Position higher in the market, Become market leader, Offer more, Expand to a new market, Give back to the community, Sustainability, Improve the customer experience |
| Round 2 | Who is your audience: what age? | Children, Teens, Adults, Middle-aged adults, Seniors |
| Round 2 | Gender? | Female, Male, All |
| Round 2 | Where are they, and what nationality? | Free text |
| Round 2 | Their monthly income? | Under 500, 500–1k, 1k–3k, 3k–5k, 5k–10k, Above 25k |
| Round 2 | Their family status? | Single, Married, Family |
| Round 2 | Who are your competitors locally, regionally and internationally? | Links + comments |
| Round 2 | Which keywords matter most, from top priority to least? | Free text |
| Round 2 | What data do you already have on your customers? | Data provider, Website or app tracking, Social media reports, Surveys, Focus groups, Newsletter or email, Sign-ups and subscriptions |
| Round 2 | Anything else we should know? | Free text |

## Website (Development, UI / UX)

| Round | Question | Answer choices |
| --- | --- | --- |
| Starter | Is this a new website or a redesign of an existing one? | New, Redesign, Other |
| Starter | What kind of website is it? | Company profile, Online shop, Marketplace, Members-only, Portfolio or blog, Event or temporary site, Other |
| Starter | What should the website do for you? | Show expertise, Present products or services, Get inquiries, Boost sales, Drive sign-ups, Build a community, Attract talent or sponsors |
| Starter | When do you need it live? | 2 weeks, 1 month, 2, 3, 4 or 5 months, Later |
| Starter | What's your estimated budget? | 6–8k, 8–12k, 12–20k, 20–30k, 30–50k, 50–80k, 100k+ |
| Look & content | What look are you after? | Minimal, Modern, Upscale, Contemporary, Cutting-edge, Formal, Other |
| Look & content | Any websites you love? | Links + comments |
| Look & content | Do you have brand guidelines? | Yes, No, Other |
| Look & content | Which brand assets do you already have? | Colours, Typefaces, Icons, Graphic elements, Photo style, Illustrations, Other |
| Look & content | Do you have a design system? | Yes, No, Other |
| Look & content | What should visitors notice first? | Main message, A remarkable fact, Featured products or services, Certifications, Testimonials, Newsletter sign-up, Other |
| Look & content | What are the main sections of the site? | Free text |
| Look & content | What secondary sections? | Free text |
| Look & content | Which other pages do you need? | Products or services, Clients and partners, Portfolio, Team, About us, Tour, Other |
| Look & content | Which languages? | English, Arabic, French, Spanish, Chinese, Turkish, Other |
| Look & content | Who is the site for (age, nationality, income, status, location)? | Free text |
| Look & content | Do you want animations? | Yes, No, Other |
| Look & content | Should it show testimonials? | Yes, No, Other |
| Features | Which sections or functions? | Blog, News, Loyalty programme, Events or contests, Portal, Centre, Hub |
| Features | Which forms? | Contact, Feedback, Complaint, Rating, Booking, RSVP, Quote request |
| Features | Which account features? | Sign in, Sign up, Log out, Newsletter, Membership, Stay signed in, Remember me |
| Features | Any members' area? | Members' interface, Exclusive content, Courses, Communities, Bootcamps, Training, Competitions |
| Features | Shopping cart features? | Added or removed messages, Follow-up, Promo codes, Checkout, Special requests, Gift wrap |
| Features | Save-for-later features? | Wishlist, Favourites, Save for later, Compare, Notify me, Accept terms, Receive offers |
| Features | What should users be able to track? | Order status, Parcel location, Live users, Tickets, Restock, Inquiries |
| Features | How will customers get support? | FAQs, Help desk, Chatbot, WhatsApp Business, Call centre, Email, Appointments |
| Features | Which pop-ups? | Welcome, Thank you, Exit intent, Promotions, Countdown, Upsell, Giveaway, Cookies, News flash, Other |
| Features | Does the site need several of any of these? | Social accounts, Languages, Maps, Currencies, Locations, User types, Aggregators |
| Features | Which currencies? | USD, EUR, GBP, AED, SAR, KWD, Other |
| Features | Which map apps? | Google Maps, Apple Maps, Waze, Other |
| Features | Which social channels to link? | Instagram, Facebook, TikTok, LinkedIn, YouTube, Pinterest |
| Features | How should social media connect to the site? | Channel links, Easy sign-up, Follow buttons, Mirrored content, Live feed, Social comments |
| Features | Which systems must it connect to? | Loyalty programme, ERP, Accounting, Payment gateway, Shipping, Delivery apps, Maps |
| Features | Any location-specific requirements? | Free text |
| Features | Does it need a physical venue component? | Yes, No, Other |
| Tech & hosting | Do you already own a domain name? | Yes, No |
| Tech & hosting | Which domain ending? | .com, .net, .ae, .sa, .kw, .io, .app, .shop, Other |
| Tech & hosting | Do you have a hosting provider? | Yes, No, Other |
| Tech & hosting | Do you have a hosting subscription? | Yes, No, Other |
| Tech & hosting | Any hosting requirements? | Free text |
| Tech & hosting | Whose servers will host it? | Group servers, Our agency's, Your own, Third party, Other |
| Tech & hosting | Any DNS requirements? | Free text |
| Tech & hosting | Which content system do you prefer? | Custom, WordPress, Drupal, Joomla, Magento, Shopify, Other |
| Tech & hosting | Must the content system be easy for your team to use? | Yes, No, Other |
| Tech & hosting | Any preferred programming language? | JavaScript, Python, PHP, .NET, Angular, Ruby, Other |
| Tech & hosting | Any specific security needs? | Yes, No, Other |
| Tech & hosting | Any SEO requirements? | Free text |
| Tech & hosting | Which performance measures matter? | Traffic, Traffic sources, Sessions, Bounce rate, Mobile, Load time, Leads, Conversion rate, Other |
| Tech & hosting | What traffic do you expect? | Free text |
| After launch | Who writes the legal texts? | Your legal team, Legal counsel, Our agency, Several parties, Other |
| After launch | Which legal pages? | Legal notice, Privacy policy, Terms & conditions, Several, None |
| After launch | Who enters the content? | Your team, Our agency, Third party, Several parties, Other |
| After launch | Who manages content after launch? | Your team, Our agency, Third party, Several parties, Other |
| After launch | Who updates the blog? | Your team, Our agency, Third party, Several parties, Other |
| After launch | Who handles ongoing SEO? | Your team, Our agency, Third party, Several parties, Other |
| After launch | Who designs banners? | Your team, Our agency, Third party, Several parties, Other |
| After launch | Who maintains hosting? | Your team, Our agency, Third party, Several parties, Other |
| After launch | Who maintains the website? | Your team, Our agency, Third party, Several parties, Other |
| After launch | Who prepares analytics reports? | Your team, Our agency, Third party, Several parties, Other |
| After launch | What's your monthly media budget for promoting the site? | Under 10k, 10–25k, 25–50k, 50–100k, 100–250k, 500k–1M, 1M+ |
| After launch | Any specific contract clauses? | Free text |
| After launch | Anything about user journeys, technical limits or accessibility? | Free text |

## Branding (Brand Design, Branding Strategy)

| Round | Question | Answer choices |
| --- | --- | --- |
| Starter | What kind of logo do you picture? | Symbol or emblem, Wordmark, Initials, Symbol + word, Illustration, Mascot, Abstract |
| Starter | Where does your brand sit between these pairs? | Classic ↔ Modern, Neutral ↔ Colourful, Funky ↔ Sharp, Feminine ↔ Masculine, Minimal ↔ Intricate, Elegant ↔ Sporty, Luxury ↔ Necessity, Conservative ↔ Extravagant, Approachable ↔ Authoritative, Casual ↔ Formal, Soft ↔ Bold, Safe ↔ Wild, Calm ↔ Dynamic |
| Starter | Which colours feel like your brand? | Red, Blue, Yellow, Green, Orange, Purple, Pink, Brown, White, Grey, Black, Gold, Silver, Bronze |
| Deeper | Which colour mood? | Soft pastel, Fresh and cool, Bright and fluorescent, Rich and warm, Deep and dark |
| Deeper | Which typeface era? | Ancient, Classical, Contemporary, Modern, Futuristic |
| Deeper | Which typeface style? | Sans serif, Serif, Script, Handwritten |
| Deeper | How heavy should the letters be? | Hairline, Thin, Light, Regular, Medium, Bold, Heavy |
| Deeper | Letter spacing? | Condensed, Standard, Extended |
| Deeper | Letter case for the name? | Title Case, lowercase, UPPERCASE, Mixed |
| Deeper | Should we design a custom font? | Yes, Other |
| Deeper | Any fonts you already like? | Free text |
| Deeper | What should people feel when they see the brand? | Free text |
| Deeper | If your brand were a friend, how would you describe them? | Free text |
| Deeper | Is there an animal that represents the brand? | Free text |
| Deeper | Any symbols that matter to you? | Free text |
| Deeper | Which famous logos do you admire, and why? | Free text |

## Social media

Audience questions already answered under About the business are skipped.

| Round | Question | Answer choices |
| --- | --- | --- |
| Starter | Which channels are you on today? | Instagram, Facebook, TikTok, YouTube, LinkedIn, Snapchat, X (Twitter) |
| Starter | What should social media achieve? | Brand awareness, Traffic, Leads, Footfall, Search volume, Engagement, Other |
| Starter | How often do you want to post? | 2 to 7 times a week, Several a day |
| Starter | What's your estimated budget? | 6–8k, 8–12k, 12–20k, 20–30k, 30–50k, 50–80k, 100k+ |
| Audience | Audience age? | Children, Teens, Young adults, Adults, Middle-aged, Seniors |
| Audience | Gender? | Female, Male, All |
| Audience | Locations and nationalities? | Free text |
| Audience | Monthly income? | Under 500 up to above 25k |
| Audience | Family status? | Single, Married, Family |
| Audience | Which languages? | English, Arabic, French, Spanish, Chinese, Russian, Other |
| Audience | What's holding you back on social? | Weak awareness, Hard to get traffic or leads, Competition, New market, Winning customers, Falling revenue, No data |
| Audience | Which opportunities do you see? | Higher positioning, Market leader, More offerings, New market, Better experience, Community, Sustainability |
| Audience | Keywords by priority, and any words to avoid (sensitive, trademarked, inflammatory, misleading)? | Free text |
| Audience | Accounts that inspire you? | Links + comments |
| Audience | Past campaigns we should see? | Links + comments |
| Content | Which channels do you want to be on? | Instagram, Facebook, TikTok, YouTube, LinkedIn, Snapchat, X (Twitter) |
| Content | How often do you post today? | Daily, Weekly, Every two weeks, Monthly, Yearly, Not at all |
| Content | Which content types? | Feed posts, Stories, Reels, Ads, Other |
| Content | Which do you prefer? | Feed posts, Stories, Reels |
| Content | Which do you need us to make? | Feed posts, Stories, Reels |
| Content | Which formats? | Images, Videos, Infographics, Polls, Carousels, User-generated content, Other |
| Content | What look? | Minimal, Modern, Upscale, High-tech, Cutting-edge, Formal, Other |
| Content | What material do you already have? | Blogs, Videos, Copy, Images, Stats, Case studies, Other |
| Content | Do you have a content library? | Yes, No, Other |
| Content | How often can we shoot? | Weekly, Monthly, Quarterly |
| Content | Tell us about the brand: FAQs, top topics, topics to avoid. | Free text |
| Content | Any offline campaigns to support? | Mall activations, Billboards, Hoardings, Radio, Sponsorships, Guerrilla, Other |
| Running it | Who handles community management (replies, DMs)? | Your team, Our agency, Third party, Several parties, Automated replies, Not needed |
| Running it | Who prepares reports? | Your team, Our agency, Third party, Several parties, Other |
| Running it | Who prepares analytics? | Your team, Our agency, Third party, Several parties, Other |
| Running it | How much do you spend on boosting posts? | None, Minimal, Basic, Average, Large, Significant, Maximum |
| Running it | How will you measure success? | Followers, Engagement rate, Website activity, Conversions, ROI, Bookings, Other |
| Running it | Anything else? | Free text |

## Digital media (media buying)

Company and audience questions already answered under About the business are skipped.

| Round | Question | Answer choices |
| --- | --- | --- |
| Starter | What should the campaign achieve? | Awareness, Traffic, Leads, Engagement, Win and keep customers, Revenue, Other |
| Starter | What's the total media budget? | 20–30k, 30–50k, 50–75k, 75–150k, 150–250k, 250–500k, 500k+ |
| Starter | How long should it run? | Under 1 month, 1–2, 2–3, 3–4, 4–6, 6–8, 8+ months |
| Starter | Is it promoting a website or an app? | Website, App, Other |
| Starter | Where should the traffic go? | App, Landing page, Services page, Online store, Lead form, Social profile, Other |
| Audience | Type of organisation? | Private, Governmental, Federal, NGO, Community-based, Non-profit, Initiative |
| Audience | Company size? | Start-up to conglomerate |
| Audience | Industry? | Same list as About the business |
| Audience | Audience age, gender, location, nationality, income, family status? | As in About the business |
| Audience | Which languages? | English, Arabic, French, Spanish, Other |
| Campaign | Is there a brand campaign already running? | Yes, No, Other |
| Campaign | What should the campaign focus on? | The brand overall, Several products, One item, Special offers, Achievements, Collaborations, Other |
| Campaign | Preferred channels? | Google Display, Programmatic, Social, Search, App stores, Amazon, Netflix |
| Campaign | Which social channels? | Instagram, Facebook, TikTok, LinkedIn, YouTube, Pinterest, Other |
| Campaign | Any traditional media? | TV, Radio, Print, Billboards, Transit, Direct mail, Other |
| Campaign | Do you work with media partners? | Yes, No, Other |
| Campaign | Is there a monthly spending cap? | Open budget, Monthly limit, Other |
| Campaign | Is the landing page ready? | Yes (link), Not applicable, Other |
| Campaign | Monthly visits today? | Under 10k up to 500k+ |
| Campaign | What did you get last month? | Purchases, Leads, Newsletter sign-ups, More traffic, Accounts, Engagement, Other |
| Campaign | What counts as a successful conversion? | Purchases, Leads, Newsletter sign-ups, More traffic, Accounts, Engagement, Other |
| Campaign | Your target numbers (KPIs)? | Free text |
| Campaign | How do you prefer to pay? | Per action, Per lead, Per engagement, Mixed, Other |
| Campaign | Which channels have performed best for you? | Search, Social ads, Display, Video, Affiliates, Email, Other |
| Campaign | How do you attribute results? | Free text |
| Creative | Are the creative visuals ready? | Yes, No, Other |
| Creative | Do you need a master visual? | Yes, No, Other |
| Creative | How many visual variations? | 3, 5, 10 |
| Creative | Do you need a 59-second hero video? | Yes, No, Other |
| Creative | And 15-second snippets? | Yes, No, Other |
| Creative | Which banner sizes? | Leaderboard, Medium rectangle, Skyscraper, Large rectangle, Mobile, Square, Billboard |
| Creative | Which video formats? | Square, Landscape, Portrait, Vertical, Other |
| Creative | What's the campaign's purpose in a sentence? | Free text |
| Creative | Anything else? | Free text |

## SEO (SEO & ASO)

| Round | Question | Answer choices |
| --- | --- | --- |
| Starter | What should SEO achieve? | More organic traffic, Leads, Higher rankings, Sales, Search volume, Phone calls, Other |
| Starter | Which websites are we working on? | Links |
| Starter | Which keywords do you want to rank for? | Free text |
| Business | Your competitors and what they promise customers? | Names + comments |
| Business | Sites or campaigns that inspire you? | Links + comments |
| Business | How do your best customers behave? | Recommend you, Spend big, Buy often, Stay with little effort, Loyal, Decide quickly, Other |
| Business | Where do most customers drop off? | Awareness, Engagement, Consideration, Purchase, Adoption, Expansion, Advocacy |
| Business | How much do you spend on advertising? | None, Minimal, Basic, Average, Large, Significant, Maximum |
| Business | Any offline marketing? | Mall activations, Billboards, Hoardings, Sports ads or radio, Sponsorships, Guerrilla, Other |
| Business | Customer pain points and topics to highlight or avoid? | Free text |
| Operations | Which email platform? | HubSpot, Mailchimp, Omnisend, Constant Contact, Brevo, Drip, Other |
| Operations | How many email subscribers? | Free text |
| Operations | Who publishes content? | Your team, Our agency, Third party, Several parties, Other |
| Operations | Who manages media? | Your team, Our agency, Third party, Several parties, Other |
| Operations | Do you need a writer with industry experience? | Industry + comment |
| Operations | What resources can you offer us? | Free text |
| Operations | Past campaigns we should link with? | Links + comments |
| Operations | Development team, email outreach, PR, past link penalties, reports and data access? | Free text |

## Campaigns and production (Production)

Audience questions already answered under About the business are skipped.

| Round | Question | Answer choices |
| --- | --- | --- |
| Starter | What's the campaign about, in a sentence? | Free text |
| Starter | What should it achieve? | Awareness, Traffic, Leads, Engagement, Win and keep customers, Revenue, Other |
| Starter | What should it focus on? | The brand overall, Several products, One item, Special offers, Achievements, Collaborations, Other |
| Starter | Budget for creative work? | 6–8k, 8–12k, 12–20k, 20–30k, 30–50k, 50–80k, 100k+ |
| Starter | Budget for production? | 20–30k, 30–50k, 50–75k, 75–150k, 150–250k, 250–500k, 500k+ |
| Starter | Budget for media? | 20–30k, 30–50k, 50–75k, 75–150k, 150–250k, 250–500k, 500k+ |
| Audience | Type of organisation and industry? | As in About the business |
| Audience | Audience age, gender, location, nationality, income, family status? | As in About the business |
| Audience | Which opportunities should it go after? | Higher positioning, Market leader, More offerings, New market, Community, Sustainability, Better experience |
| Audience | Campaigns that inspire you? | Links + comments |
| Deliverables | Do you have a campaign plan already? | Yes, No, Other |
| Deliverables | Do you need a master visual? | Yes, No, Other |
| Deliverables | How many visual variations? | 3, 5, 10 |
| Deliverables | Which banner sizes? | Leaderboard, Medium rectangle, Skyscraper, Large rectangle, Mobile, Square, Billboard |
| Deliverables | A 59-second hero video? | Yes, No, Other |
| Deliverables | 15-second snippets? | Yes, No, Other |
| Deliverables | Which video formats? | Square, Landscape, Portrait, Vertical, Other |
| Deliverables | How long should it run? | 1–2 months, 4–8 months, Other |
| Deliverables | An animated logo? | Yes, No |
| Deliverables | One animated logo across the whole campaign? | Yes, No |
| Deliverables | A sonic signature (sound logo)? | Yes, No |
| Deliverables | An original soundtrack? | Yes, No |
| Deliverables | Variations of the track? | Yes, No |
| Deliverables | An exclusive signature line? | Yes, No |
| Deliverables | Online activations? | Social contest, Quiz or poll, Influencers, Gamification, Webinar, Virtual experience, Other |
| Deliverables | Offline activations? | Mall, Outdoor, Live demo, Coupons, VR, Prize contest, Other |
| Deliverables | Guerrilla ideas? | Event ambush, Media takeover, Roadshow, Sampling, PR stunt, Extended billboard, Other |
| Deliverables | How much physical space (m²)? | 2, 3, 5, 8, 10, 25, Other |
| Video & sound | What's the story of the video? | Free text |
| Video & sound | Who are the characters? | Free text |
| Video & sound | What film style? | Comedic, Dramatic, High-energy, Retro, Magical, Documentary, Other |
| Video & sound | What emotion should it leave? | Joy, Inspiration, Nostalgia, Excitement, Empathy, Suspense, Other |
| Video & sound | What overall mood? | Bold and cinematic, Inspirational, Corporate, Heart-warming, Soothing, Dramatic, Other |
| Video & sound | What colour grade? | Warm, Moody, Retro, High contrast, Rich and saturated, Unconventional, Other |
| Video & sound | Which visual treatment? | 2D animation, 3D animation, Illustration, Motion graphics, Text titles, Subtitles, Other |
| Video & sound | How many sound effects? | Many, Some, Few |
| Video & sound | Music genre? | Electro, Dance, Pop or indie, R&B or hip hop, Instrumental, Classical, Other |
| Video & sound | Vocal style? | Soulful, Mainstream, Indie folk, Rock, Jazzy, Operatic, Other |
| Video & sound | Voice-over? | Woman, Man, Girl, Boy, Older woman, Older man, Other |
| Video & sound | Voice tone? | Hard sell, Persuasive, Funny, Happy, Friendly, Wise, Soft sell, Calm, Bold, Intense, Seductive, Other |
| Video & sound | Voice pace? | Fast, Moderate, Slow |
| Video & sound | Accent? | American, British, French, Spanish, Arabic, Colloquial Arabic, Other |
| Video & sound | Director preference? | From abroad, Foreign but local, Local working abroad, Local, A collaboration |
| Video & sound | Do you have a production house? | Yes, No |

## Events

Audience questions already answered under About the business are skipped.

| Round | Question | Answer choices |
| --- | --- | --- |
| Starter | What's the occasion? | Brand launch, Product launch, Convention, Seminar, Exhibition, Art show, Fundraiser, Workshop, Team building, Open day, General assembly, Roadshow, Anniversary, Other |
| Starter | Has the event got a name? | Yes, No, Other |
| Starter | Is the date set? | Yes, No, Other |
| Starter | How many guests? | Under 50, 50–100, 100–500, 500–1k, 1k–5k, 5k–10k, 10k+ |
| Starter | What's the estimated budget? | 20–30k, 30–50k, 50–75k, 75–150k, 150–250k, 250–500k, 500k+ |
| Details | Is the venue booked? | Yes, No, Other |
| Details | How much space (m²)? | 5, 8, 10, 25, 100, Other |
| Details | What's the purpose and theme? | Free text |
| Details | What should it achieve? | Higher positioning, New markets, Leads, Awareness, Revenue, Give back, Other |
| Details | Audience age, gender, location, nationality, family status? | As in About the business |
| Experience | How will guests be invited? | Printed invites, Personal e-invites, Email campaign, Event page, Social media, Influencers, Other |
| Experience | What entertainment? | Keynote, Panel, Interactive exhibit, Networking, Live performance, Contest, Other |
| Experience | Music? | Electro, Calm, Pop or indie, R&B or hip hop, Instrumental, Classical, Other |
| Experience | Colour scheme? | Black and white, Earthy, Metallic, Cool, Warm, Dark, Other |
| Experience | What do you need us to provide? | Furniture, Decoration, Booth, Invitation design, Printed handouts, Crew and equipment, Other |
| Experience | Any sponsors? | Yes, No, Other |
| Experience | Logistics to plan for? | Parking, Transport, Dress code, RSVP, Check-in, Accessibility, Other |
| Experience | Anything else? | Free text |
`;
