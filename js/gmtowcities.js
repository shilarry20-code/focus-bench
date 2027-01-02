'use strict';
/* The story's cities, written short. TS_TEXT[country] holds them in travel order, and tsRead turns them into levels.
     = city | how hard (0-1) | wind: every, strength (an s in front makes it snow, a k makes it sink, a d brings drums, an f brings fog, an h holds festivals (and makes the building a fifth taller), a p makes them picky (and how many times they'll put up with it), a g gives them a plan that says what every so-many-th floor has to be, an n makes every floor narrower (.7 is 70% as wide), an i makes them slide on after they land (that many notches at most), a c has a ferry bring that many at a time, an l puts a cliff on the right (on the left if it's under 0): how much room it leaves, and how much the building tips away from it after each floor; more than one with a space between) | lean | soft | scene | ground
     @ key Name | skin | hair | clothes | hairstyle                    a customer (they can turn up again in later cities)
     kind | the job's name | who: what they say // who: more | the floors
   kinds: tall, order, calm, fixed, rescue, race, side (always the 7th, and it can be skipped), mark (always the 8th).
   the floors: in an order "+A" (has it), "A > B" (A somewhere above B), "A ^ B" (A right on top of B), "A !" (on the very top),
   split by ;. In fixed and rescue a list, and a rescue starts with L or R, the way it's leaning. In a race it's who's building,
   and their name if they aren't the one talking. A landmark can end with => who: what they say afterwards.
   Heights, goals and how hard it gets come from the city's number, so they climb evenly along the way. */
const TS_TEXT = {us: `
= philadelphia | .3 | 3,1.1 | 0 | 0 | rows | green
@ sal Sal|#e6b48c|#3a2c26|#3f7a5a|cap
@ denise Denise|#8f5a3c|#2a2020|#c8453a|bun
tall|Hold the onions|sal: I've sold sandwiches on this corner for twenty-two years, and now I want to live above it. Thirty-four stories, and don't block my sign.
order|The lunch line|sal: My customers stand outside for an hour. Give them an arcade to wait in, and put the diner right on top of it so they can smell it.|Diner ^ Arcade
calm|The good china|denise: I run the history tours, and we're moving a tea set that's older than the country. I've got it on my lap. Please, please go slowly.
fixed|Parade leftovers|denise: These were floats in the parade last week. The city says they've got to be off the street by tonight, so they all have to go in.|Flower shop,Dance studio,Jazz club,Popcorn factory,Hot dog stand,Roller coaster
rescue|My cousin's shortcut|sal: My cousin said he didn't need plans. He had a feeling. This is what the feeling looks like.|R Noodle bar,Basketball court,Cinema
race|North side, south side|sal: The guy across the street says his sandwiches are better, and now he says his building's going to be better too. I can't let both of those stand.|sal:the guy across the street
side|The top of the steps|denise: There's a lot at the top of a very long flight of steps. Everybody runs up it once and then goes home. The wind up there is something else.
mark|Old City Tower|denise: They want a tower where the market used to be. Clock works inside, so the tour groups stop asking me what time it is, and the newsroom somewhere above that.|Newsroom > Clock works => denise: It looks like it's always been there. That's the nicest thing I know how to say about a building.

= washingtondc | .31 | 4,1.2 | 0 | 0 | capital | green
@ okafor Mr. Okafor|#5f3a26|#bdb6b0|#2f4a73|short
@ grace Grace|#f0c6a2|#8a4b2a|#8a5fa8|long
tall|Eleven signatures|grace: I'm the intern, so I got the building permit signed. It took eleven people and nine weeks. You can start now. Right now, before anybody changes their mind.
order|Rocks from space|okafor: My museum was given a very large meteorite, and nobody asked how much it weighs. I need a proper floor for it, and a dentist somewhere above it. The dentist was here first.|Dentist > Meteorite museum
calm|The long vote|grace: There's a vote going on next door and it's been nine hours. If the lights so much as flicker, they have to start over.
race|The other committee|grace: There were two committees, so now there are two buildings. Ours has to be done first or my boss is going to be impossible.|grace:the other committee
fixed|Lost and found|okafor: These have been in our basement since before I worked here. The form says "return to owner" and the owner is now you.|Wizard's study,Newsroom,Grandma's parlor,Meteorite museum,Tailor,Clock works
rescue|Budget cuts|okafor: They ran out of money after three floors and called it finished. I'd call it a lot of things, but not that.|L Newsroom,Print shop,Clock works
side|No ladders after dark|okafor: We'd like one on the long lawn. There's nothing out there to stop the wind, and the whole city will be able to see if it goes wrong. I thought I should mention that.
mark|The People's Tower|okafor: This one's for everybody, so everybody gets a say. They agreed on two things: a whale tank, and a greenhouse on the very top. It took them a year.|+Whale tank;Greenhouse ! => grace: I got a picture with it! I'm sending it to my mom. She still thinks I just make copies.

= charleston | .31 | 2,.8 | 0 | 0 | porch | south
@ odette Miss Odette|#7a4a30|#d9d4cf|#e0a030|bun
@ beau Beau|#edc3a0|#b9854a|#3f6f9a|cap
tall|Come sit down|odette: You've been on that boat all night, so sit down and have something cold. Then you can build me thirty-four stories. In that order.
calm|Afternoon nap|odette: My husband naps from two to four. He's done it for fifty years and nothing's ever woken him up. Let's not be the first.
order|Fresh off the boat|beau: I catch the shrimp and my sister cooks them. She wants a fancy restaurant, and I want a whale tank under it. I don't have a whale. I just think it'd look good.|Fancy restaurant > Whale tank
rescue|After the storm|beau: The storm came through on Tuesday and took most of my dock. It left me this. I'd rather it had left the dock.|R Family flat,Juice stand,Whale tank
fixed|The estate sale|odette: My great-aunt left me all this, and she put it in writing that none of it gets sold. She was like that.|Grandma's parlor,Flower shop,Haunted hotel,Tailor,Greenhouse,Bakery
race|The other porch|odette: Mrs. Hadley next door is putting up a building, and she's told the entire church hers will be finished first. I'm a patient woman, but not about this.|odette:Mrs. Hadley
side|Out on the sandbar|beau: There's a little island that's only there at low tide. I'm not saying it's a good idea. I'm saying nobody's ever done it.
mark|Harbor House|odette: I'd like a place where the whole street can sit out of an evening. Jazz club in the middle, and the flower shop somewhere over it, so it smells nice when the doors are open.|Flower shop > Jazz club => odette: Well, now. I'm going to be out on that porch every night until they make me come in.

= miami | .32 | 2,1 | 0 | 0 | deco | tropic
@ yolanda Yolanda|#b97a50|#2a1d22|#d84a86|long
@ rene Don Rene|#d9a07a|#e8e2da|#f4ead6|bald
tall|Ocean view|yolanda: Every apartment I've looked at says "ocean view" and then you have to lean out of the bathroom window. Get me up high enough that it's true.
order|Dance till breakfast|yolanda: My dance studio opens at ten at night. People come out at six in the morning and they're starving, so put the bakery right underneath.|Dance studio ^ Bakery
calm|Don Rene's move|rene: We've been playing this game of dominoes since 1994. They're all standing on their ends. You understand what I'm asking you.
fixed|The cruise left without them|yolanda: The cruise ship was too heavy, so they left these on the dock. Free floors! We just have to use all of them, or I have to pay for parking.|Roller coaster,Juice stand,Dance studio,Hot dog stand,Arcade,Fancy restaurant
race|Mercer on the beach|mercer: Lovely spot. I'm putting up forty stories of glass right in front of your view. Should be done by lunch. // yolanda: Oh, I don't like him at all.|mercer
rescue|Built on a bet|rene: My nephew built this because somebody told him he couldn't. I have to be honest, they were nearly right.|L Juice stand,Penthouse,Aviary
side|Hurricane season|rene: The radio says there's a big storm tonight. My neighbors are putting boards on their windows. And you want to build? I'll bring a chair, I have to see this.
mark|The Flamingo|yolanda: Everything here's pink, so I want it to have a name people remember. Aviary somewhere in it for the birds, and a penthouse on the very top with a party already going on.|+Aviary;Penthouse ! => rene: Good. Now it's your move. No, in the game, sit down.

= atlanta | .33 | 3,1 | 0 | 0 | glass | south
@ keisha Keisha|#6f432c|#1f1a1f|#2f9a9a|bun
@ barnes Coach Barnes|#8a5638|#5a5350|#c8453a|cap
tall|Delayed again|keisha: I work at the airport, so I know everybody in this city is late for something. Thirty-five stories, and take the time you need. It'll make a nice change.
fixed|Unclaimed baggage|keisha: You wouldn't believe what people leave at an airport. Somebody checked in a bowling alley and never came back for it.|Bowling alley,Tailor,Cat hotel,Diner,Jazz club,Studio flat,Arcade
order|Home court|barnes: My kids practice in a parking lot. Get them a real court, and put a popcorn factory above it. Nobody comes to the games for the basketball, I've made my peace with that.|Popcorn factory > Basketball court
calm|Please remain seated|keisha: There's a control tower next door and they say your crane's making them nervous. Could you do this one very smoothly? They've asked twice.
rescue|Second string|barnes: I let the team try building this themselves. Good effort. Terrible building. We're going to talk about it on Monday.|R Basketball court,Popcorn factory,Hot dog stand
race|Fourth quarter|barnes: The other school's building a gym too. I told my kids it isn't about winning. Don't tell them, but it's a bit about winning.|barnes:the other school
side|End of the runway|keisha: The cheapest land in the city is at the end of the runway. You get a big push of wind every time one takes off, and one takes off every minute.
mark|Peachtree Point|barnes: Three things in this town get people out of the house: a game, a movie and something to eat. Put a cinema in it and a basketball court above that, and I'll sort out the food.|Basketball court > Cinema => keisha: The pilots are using it to find the runway. I don't think they were supposed to tell me that.

= nashville | .33 | 4,1.3 | 0 | 0 | rows | green
@ june June|#f2cdb0|#c9853f|#3f6f9a|long
@ hank Hank|#e6b48c|#8d8782|#7a5a3c|cap
tall|First verse|june: I moved here with a guitar and two hundred dollars. I've still got the guitar. Could you build me something I could write a song about?
calm|One take|june: I've got the studio for one hour and I can only afford the one. If the floor shakes on the last note, that's the record.
order|Upstairs, downstairs|hank: I fix instruments, and I need it quiet. My brother runs a jazz club, and he needs me to stop complaining. Put a library or something between us. Fine, a print shop. Anywhere above him.|Print shop > Jazz club
rescue|A sad song|june: My ex built this. It leans, it creaks, and it was never finished. I already wrote the song, I just need the building gone. Or fixed. Fixed would be a better ending.|L Studio flat,Jazz club,Tailor
race|Battle of the bands|june: There's another band that wants our spot, and the owner says whoever gets a roof up first can have it. They've got a drummer who used to be a roofer.|june:the other band
fixed|The tour bus|hank: The band broke up, and they left everything in my yard. I'm too old to have a yard full of a band.|Noodle bar,Dance studio,Haunted hotel,Flower shop,Jazz club,Pizza kitchen
side|The high lonesome|hank: There's a hill outside town that whistles when the wind hits it. Key of G. Hard place to build, but it's always in tune.
mark|The Song House|june: I want a place where anybody can walk in and play. Jazz club on the very top, so you can hear it all over town, and a diner somewhere below for when they're done.|+Diner;Jazz club ! => june: I finished the song. It's got a happy ending now, and I didn't even have to make it up.

= stlouis | .34 | 3,1.1 | 0 | .12 | arch | green
@ gus Captain Gus|#f0c6a2|#e8e2da|#2f4a73|cap
@ thea Thea|#b97a50|#4a2b20|#5f9f62|puffs
tall|Mud on your boots|gus: That's river mud you're standing on. It's soft, so if your building starts to lean, it'll sink that way a little. Keep her level and you'll be fine.
order|Frozen custard|thea: I make custard, and in August the line goes around the block. Put a whale tank above the shop. I mean a bakery. A bakery with a whale tank above it. People need something to look at.|Whale tank > Bakery
fixed|Cargo for somebody|gus: I've been hauling these up and down the river since spring, and nobody's ever at the dock to sign for them. You've got hands. You'll do.|Meteorite museum,Beehives,Print shop,Family flat,Diner,Whale tank
calm|Brain surgery|thea: My sister's a surgeon, and the hospital's right behind this lot. She says it's a long one today and she'd like the ground to stay where it is.
rescue|High water|gus: The river came up last month and had a go at this one. It's stubborn, though. I like that in a building.|R Diner,Family flat,Print shop
race|Steamboat race|gus: Old Captain Pruitt says his side of the river builds faster. He's been wrong about everything since 1981, and I'd like to keep it going.|gus:Captain Pruitt
side|Halfway across|gus: There's an island in the middle of the river, and it's all mud. I've wanted to see a tower on it since I was nine.
mark|Gateway Tower|thea: People come here on their way to somewhere else. I'd like one reason for them to stay the night. Roller coaster in it, and a family flat somewhere above, for whoever's brave enough to live there.|Family flat > Roller coaster => gus: Go on downriver with me. New Orleans by Friday, if you don't mind sleeping next to a mule.

= neworleans | .34 | 3,1 | 0 | .18 | balcony | south
@ celeste Celeste|#8f5a3c|#3a2a24|#8a5fa8|long
@ al Big Al|#5f3a26|#2a2020|#e0a030|cap
tall|Below the river|celeste: The river's up there and we're down here, so nothing in this city stays straight for long. Don't worry about it. We don't.
order|Powdered sugar|celeste: I want my bakery right on top of a jazz club. The music comes up through the floor, and the sugar comes down through the ceiling. It works for everybody.|Bakery ^ Jazz club
rescue|It was like this when I got here|al: Everybody says this one's haunted. I lived in it for a year and the only strange thing was that my soup was always crooked.|L Haunted hotel,Bakery,Dance studio
calm|Sleeping it off|celeste: It's the morning after the parade. The whole street's asleep, some of them on the street. Let's not wake anybody.
fixed|Costume trunk|al: The parade's over, and somebody's got to put all this somewhere. We had a vote while you were asleep.|Haunted hotel,Dance studio,Tailor,Flower shop,Jazz club,Popcorn factory,Cat hotel
race|Two brass bands|al: The band on the next block says they're louder than us, and that's true. But they also say they're faster, and I won't have that.|al:the band on the next block
side|The crooked lot|al: I own a lot where you can put down a marble and it'll roll to the river by itself. I've done it. It took four minutes.
mark|The Second Line|celeste: We want the whole parade in one building. Dance studio, and a jazz club somewhere above it, and please make it tall. I want them to hear it in Texas.|Jazz club > Dance studio => al: That's how you do it! Everybody out in the street! No, really, it's a parade now, you've got to come.

= sanantonio | .35 | 4,1.2 | 0 | 0 | mission | desert
@ carmen Carmen|#c98a5e|#2b2024|#e0553a|long
@ wes Wes|#dca57c|#7b4a2a|#7a5a3c|cap
tall|Down by the river|carmen: I drive one of the river boats. I point at buildings all day and tell people stories about them. Give me a new one to point at.
order|A proper breakfast|wes: I get up at four, and nothing's open. I'd like a diner, and a tailor somewhere above it. I've had these pants since high school.|Tailor > Diner
calm|Wedding on the water|carmen: There's a wedding on my boat right now. The cake's got five layers, and it's standing up in the middle of the boat with nothing holding it.
race|Faster than a horse|wes: My neighbor says there's nothing on my ranch that's fast. I said I know some builders. So that's where we are.|wes:Wes's neighbor
rescue|The bull got loose|wes: It was straight until the bull leaned on it. He's sorry. Well, he's a bull, so I don't know that he's sorry.|R Flower shop,Diner,Popcorn factory
fixed|Fiesta supplies|carmen: The party's been moved to next year, and I've got a boat full of it. If I take it home, my mother's going to ask questions.|Hot dog stand,Dance studio,Juice stand,Roller coaster,Pizza kitchen,Flower shop
side|Nothing for miles|wes: I've got land way out past the last fence. Only thing between here and Canada is the wind, and it comes through every day.
mark|Lone Star Lookout|wes: I want to be able to see my whole ranch without getting on a horse. Drive-in movies somewhere in it, and a penthouse on the very top with a good chair.|+Drive-in movies;Penthouse ! => carmen: I've already got a story for the tour. I made it a bit more exciting. There's an alligator in it now.

= denver | .36 | 3,1.3 | 1.5 | 0 | peaks | snow
@ skye Skye|#f0c6a2|#b5622f|#3f9a8a|puffs
@ hahn Dr. Hahn|#ecc49c|#8b8580|#5b7fa8|bun
tall|A mile up already|skye: You might feel out of breath. That's normal, there's less air up here. There's plenty of wind, though, so I guess it evens out.
order|Weather permitting|hahn: I forecast the weather, and I need my newsroom above a greenhouse. If the plants look worried, I know it's going to snow. I wouldn't tell my boss that.|Newsroom > Greenhouse
calm|Snow on the roof|skye: There's a whole lot of snow sitting on that mountain, and it's thinking about coming down. So no banging, no dropping, and nobody sneeze.
rescue|Base camp|skye: My climbing club built this one. We're great at going up things. It turns out that isn't the same as building them.|R Student digs,Basketball court,Greenhouse
fixed|Ski season's over|hahn: The ski lodge is clearing out for the summer. They gave me the lot, and they were already driving away when I said I didn't want it.|Noodle bar,Arcade,Fancy restaurant,Studio flat,Cinema,Cat hotel
race|To the summit|skye: My brother and I race each other up everything. Mountains, stairs, you name it. He's on that one over there. Go!|skye:Skye's brother
side|Above the trees|hahn: I need a weather station where the weather actually happens. You'll get a strong gust on every floor. I know that because I checked.
mark|The Fifteenth Peak|skye: I've climbed all the big ones, so I need a new one. Put a dragon's nest in it. My niece asked for that, and she's six, so it isn't up for discussion. Dr. Hahn's newsroom goes on the very top.|+Dragon's nest;Newsroom ! => hahn: It's tall enough to have its own weather. I'm going to have to get a bigger map.

= saltlakecity | .36 | 3,1.1 | 0 | .12 | peaks | desert
@ amos Amos|#e9bd98|#d8d4cf|#5b6b4a|bald
@ lena Dr. Lena Park|#ecc49c|#2a2426|#c98a3e|short
tall|Salt of the earth|amos: My family's been digging salt here for four generations. It's good solid ground, mostly. Just don't lean on the bits that look wet.
fixed|What we dug up|lena: I dig up dinosaurs, but this week we hit a storage unit. It was all very well preserved. Please use every floor, I've got it all labeled.|Meteorite museum,Wizard's study,Grandma's parlor,Dragon's nest,Dentist,Bowling alley
calm|A hundred and fifty million years old|lena: I've got a whole skeleton laid out on the floor, and none of it's glued yet. Please think of me every time you let go of something.
order|Pass the salt|amos: I supply every pizza kitchen in the state. I'd like to live right on top of one. A family flat will do me fine.|Family flat ^ Pizza kitchen
rescue|It sank a bit|amos: I told them that was the lake bed. They said it looked dry. It does look dry, I'll give them that.|L Pizza kitchen,Dentist,Meteorite museum
race|Bone against bone|lena: There's another museum that wants my dinosaur. Whoever has a building ready first gets to keep him. His name's Gerald.|lena:the other museum
side|Out on the flats|amos: It's white and flat in every direction, and it looks lovely. It's also soft as porridge. People come out here to race cars and go home without them.
mark|Gerald's House|lena: Gerald needs a home, and he's ninety feet long. Put a meteorite museum in there so he's got something to look at. That's a joke. Put the clock works somewhere above it. That isn't.|Clock works > Meteorite museum => lena: He fits! His tail's out of the window, but he fits. Nobody tell the fire department.

= lasvegas | .37 | 2,1 | 0 | 0 | neon | desert
@ vince The Great Vince|#edc3a0|#2b2220|#5a4a78|slick
@ dottie Dottie|#f1cbae|#e39a6a|#d84a86|bun
tall|For my first trick|vince: Ladies and gentlemen, an empty lot! And in a moment, a tower! I've told everybody it's magic, so if you could stay behind the curtain, that'd be a big help.
order|Married by noon|dottie: I do forty weddings a day. I'd like a flower shop in the building, and a tailor somewhere above it. You'd be amazed how many people turn up with neither.|Tailor > Flower shop
calm|House of cards|vince: I'm going for the world record, and I'm on the last two cards. Don't drop anything near me. In fact, don't breathe.
race|Across the strip|mercer: Forty stories, all gold, and I've booked the fireworks already. What have you got? // dottie: They've got manners, for a start.|mercer
fixed|The casino closed|dottie: They shut down the old place and told us to take what we liked. I took all of it. I've never been good at that sort of thing.|Arcade,Fancy restaurant,Jazz club,Roller coaster,Popcorn factory,Studio flat
rescue|The disappearing tower|vince: It was supposed to vanish, and it only went halfway. The audience clapped, but I could tell they were being nice.|R Wizard's study,Arcade,Popcorn factory
side|Double or nothing|vince: They'll let me keep the lot if you can build on it during a desert storm, without missing a single question. If you can't, I have to give back the rabbit.
mark|The Big Finish|vince: I want the tower that ends the show. Roller coaster inside, and a wizard's study on the very top. It's for me. I'm the wizard.|+Roller coaster;Wizard's study ! => vince: Did you hear that? They were standing up! Well, a lot of them were already leaving, but they did it standing up.

= phoenix | .37 | 4,1.5 | 0 | 0 | mesa | desert
@ marisol Marisol|#b97a50|#3a2420|#5f9f62|puffs
@ earl Earl|#dca57c|#e8e2da|#d9a24a|cap
tall|A dry heat|earl: It's a hundred and eight today, but it's a dry heat. That's what we say so people will keep moving here. Thirty-six stories, and drink some water.
order|Don't touch those|marisol: I grow cactus, and I need a greenhouse with a dentist somewhere above it. You'd be surprised how many people try to take a bite.|Dentist > Greenhouse
calm|Lizard eggs|marisol: There's a nest right at the edge of the lot, and they're due to hatch today. The mother's watching you, and she hasn't blinked since you got here.
fixed|Yard sale|earl: I've retired four times now, and every time I buy a hobby. My wife says it all goes today, or I go with it.|Beehives,Bowling alley,Aviary,Print shop,Juice stand,Wizard's study
rescue|Melted|earl: They left it standing in the sun all summer with nobody looking after it. I won't say it melted. But look at it.|L Bowling alley,Tailor,Beehives
race|Before it gets hot|marisol: There's a crew across the road that starts at five in the morning. If they get a roof on before us, they get the shade, and I've seen what people here will do for shade.|marisol:the crew across the road
side|Dust storm|earl: You see that brown wall on the horizon? That's not a hill. You've got about ten minutes, and it's going to blow the whole time.
mark|The Shade|marisol: I want a tower so tall that the whole neighborhood gets some shade out of it. Greenhouse in there somewhere, and a juice stand on the very top for whoever makes it up.|+Greenhouse;Juice stand ! => earl: I'm standing in the shade. In Phoenix, in July. I might cry, but I can't spare the water.

= losangeles | .38 | 4,1 | 0 | 0 | palms | tropic
@ bianca Bianca|#e8b78f|#2a1d22|#3a3a44|short
@ kenji Kenji|#ecc49c|#2b2220|#e0a030|cap
tall|Take one|bianca: I'm shooting a movie about two builders and a crane. I don't have actors, a script or a crane, so I'm just going to follow you around. Ignore me.
order|The long way to work|kenji: It takes me two hours to go six miles. So I want to live at work. Put a studio flat right on top of the arcade, and I'll never have to get on the freeway again.|Studio flat ^ Arcade
calm|Quiet on set|bianca: We're recording a whisper. It's a very important whisper, and we've done it thirty-one times. Do you think you could build quietly?
race|The sequel|bianca: Another studio's making the same movie, and they've got a bigger crane. If they wrap first, nobody's going to watch mine.|bianca:the other studio
fixed|The prop house|bianca: These are all from movies you've seen. Well, movies I've seen. They need them out of the warehouse, and they're very sentimental about it.|Haunted hotel,Dragon's nest,Cinema,Tailor,Diner,Wizard's study
rescue|Just for the camera|kenji: They built it to look like it was falling over, for a disaster movie. They did a really good job. Too good. Now somebody wants to rent it.|R Studio flat,Cinema,Dragon's nest
side|Fault line|kenji: I found a cheap lot. The guy selling it wouldn't step onto it himself, and he was talking pretty fast. It's got a slope, too.
mark|The Premiere|bianca: We need somewhere to show the movie. Cinema in the building, and a popcorn factory right on top of it, so it comes down a chute. I've drawn the chute, don't worry about the chute.|Popcorn factory ^ Cinema => bianca: They liked it! One of them asked who played the builders. I told him you were unknown, but very natural.

= sanfrancisco | .39 | 3,.9 | 2 | 0 | bay | green
@ mei Mei|#ecc49c|#3a2c26|#c8453a|bun
@ arlo Arlo|#efc4a0|#a9753c|#7d4c70|long
tall|All uphill|arlo: I drive one of the cable cars. I've gone up and down the same hill for nineteen years. Nothing here's level, so check which way you're tipping before you start.
calm|Sourdough|mei: This starter's a hundred and sixty years old. My great-great-grandmother brought it here, and it does not like being moved around. Please be polite to it.
order|Sun's out somewhere|mei: The fog never gets above the twentieth floor. So I'd like a greenhouse, and it has to go somewhere above my bakery, where there's actually some sun.|Greenhouse > Bakery
rescue|Rolled into place|arlo: The brakes went on a delivery truck at the top of the hill, and this is where it all stopped. Somebody put a door on it and started charging rent.|L Bakery,Student digs,Arcade
fixed|The roommates|arlo: There are seven of us in one apartment, and we've decided to stay friends by not living together. Same building, different floors. That's the deal.|Student digs,Cat hotel,Noodle bar,Beehives,Arcade,Dance studio,Studio flat
race|Who's got the better view|mei: There's a man building across the street, and he's going to block my view of the bridge. Unless we block his first. I'm not proud of it.|mei:the man across the street
side|The crookedest street|arlo: You know that street with all the bends in it? There's an empty lot on the fourth one. I go past it every day, and I still feel sick every time.
mark|Above the Fog|mei: I want one building that sticks out of the top of the fog, so you can see where the city is. Whale tank down in the gray part, and the greenhouse on the very top, in the sun.|+Whale tank;Greenhouse ! => arlo: I took the car up this morning and everything was gray. And then there it was, way up in the sunshine. I rang the bell for it.

= portland | .39 | 3,1 | 0 | .1 | bridges | green
@ fern Fern|#f2cdb0|#6b8f5a|#8a6a4a|short
@ otis Otis|#7a4a30|#4a4444|#3f6f9a|bald
tall|It's only rain|fern: It isn't really raining. This is more of a mist. We only call it rain when you can't see your own bike. Shall we start?
order|A very large bookshop|otis: I've got a million books and nowhere to put them. A print shop would do it, as long as there's somewhere with coffee right on top. A diner's fine, if they promise not to spill.|Diner ^ Print shop
calm|The quiet car|otis: There's a reading group in the lobby, and they're forty pages from the end. Somebody's about to find out who did it.
fixed|Everything's been reused|fern: I only build with things that have been used before. I found all these on the side of the road, and it'd be a shame to waste any of them.|Beehives,Greenhouse,Tailor,Juice stand,Cat hotel,Print shop,Pizza kitchen
race|Two wheels|fern: My roommate's building hers out of bicycles. I told her it wouldn't work, and she's on the ninth floor already.|fern:Fern's roommate
rescue|Mushrooms|otis: It's been a wet year, and this one's a bit soft at the bottom. There are mushrooms on the second floor. Fern says they're the good kind.|R Print shop,Greenhouse,Noodle bar
side|In the woods|fern: There's a clearing out in the forest, and the trees said it was okay. I asked. The ground's very soft, and it's been raining since October.
mark|The Treehouse|fern: I want a building that feels like a tree. Aviary in it for the birds, and beehives on the very top. Otis has asked me to say he also wants a chair.|+Aviary;Beehives ! => otis: I got my chair. I've been sitting up there all day, and a bird has made friends with my hat.

= seattle | .4 | 2,.8 | 0 | 0 | needle | green
@ ingrid Ingrid|#f2cdb0|#e0b860|#3f7a5a|long
@ raj Raj|#b97a50|#1f1a1f|#d9822b|cap
tall|Coffee first|ingrid: I can't talk about the building until I've had my coffee. All right, now I can. Thirty-eight stories, please, and the view should be of the water.
calm|Foam art|ingrid: I'm in the final of the latte championship. I'm pouring a swan. It's going very well so far, and I'd like it to keep having a neck.
order|Catch!|raj: I throw fish for a living. I stand at the top and my partner stands at the bottom. So I need a fancy restaurant, and a whale tank somewhere below it. I'll do the rest.|Fancy restaurant > Whale tank
rescue|Version one|ingrid: A software company built this. They said they'd fix it in the next version, and then they all went to work somewhere else.|L Arcade,Newsroom,Studio flat
fixed|Wet season|raj: The warehouse roof has been leaking since September, so all this needs somewhere dry to go. I've been keeping it under one umbrella.|Noodle bar,Newsroom,Whale tank,Flower shop,Penthouse,Dentist
race|Mercer's new app|mercer: I've got an app that builds the tower for me. I don't even have to be here. I only came to watch your face. // raj: Can I throw a fish at him?|mercer
side|On the water|raj: They live on boats here, so why not build on one? It's tied up at both ends. It does move a bit when the ferry goes by, and the ferry goes by a lot.
mark|The Lighthouse|raj: The boats can't see a thing when the clouds come down. Give them something to aim for. Newsroom in the middle, and the penthouse on the very top with every light on.|+Newsroom;Penthouse ! => ingrid: I can see it from my boat. I can see it from everywhere. I might have to buy a curtain.

= anchorage | .41 | 2,1.2 | 0 | 0 | peaks | snow
@ noah Noah|#c98a5e|#2b2024|#c8453a|cap
@ ruth Aunt Ruth|#b97a50|#cfc9c4|#5b7fa8|bun
tall|Mind the moose|noah: I fly the mail plane. If a moose walks onto the site, don't argue with him, just have your lunch and wait. They always leave in the end.
order|Dogs first|ruth: I've got fourteen sled dogs, and they eat before I do. There isn't a dog hotel, so the cat hotel will have to do. Nobody tell them. Put a bakery somewhere above it, that one's mine.|Bakery > Cat hotel
calm|Thin ice|noah: I've parked the plane on the lake, and the ice is making a noise. I'm sure it's fine. Could you put things down gently until I've moved it?
fixed|The last boat before winter|ruth: This came on the last boat, and there won't be another until spring. Whatever you don't use, we'll be looking at all winter.|Cat hotel,Cinema,Bakery,Tailor,Family flat,Greenhouse,Arcade
rescue|The snow melted|noah: It was built in February, and it was perfectly straight in February. Then it turned out that one side of it was standing on snow.|R Family flat,Bakery,Haunted hotel
race|The big race|ruth: My cousin and I have raced dogs against each other for thirty years. This year we're both too old, so we're racing you.|ruth:Ruth's cousin
side|Midnight sun|noah: It's light all night up here in June, so nobody's ever going to tell you to stop. The wind doesn't stop either. I'll bring you a sandwich at three.
mark|The North Tower|ruth: In the winter the lights come out, green ones, right across the sky. I'm too old to stand in the snow for them now. Put a cinema in there for the rest of the year, and a greenhouse on the very top, so I can sit in the warm and look up.|+Cinema;Greenhouse ! => ruth: They came out last night. I had a blanket and a cup of tea, and all fourteen dogs. Thank you.

= honolulu | .42 | 2,1 | 0 | .1 | island | tropic
@ kai Kai|#a86d47|#2a1d18|#3f9a8a|short
@ leilani Auntie Leilani|#b97a50|#4a4040|#d84a86|bun
tall|No rush|kai: You came all the way out here, and you want to start working? The waves are good until ten. All right, all right. But after this one you're getting in the water.
order|Shave ice|leilani: I want a juice stand, and my dance studio somewhere above it. The girls practice all afternoon, and then they come down the stairs like a herd of elephants.|Dance studio > Juice stand
calm|Turtle on the beach|kai: See that rock? That's not a rock, that's a turtle, and she's asleep. We don't wake them up. We just work around her, nice and quiet.
fixed|The container ship|leilani: Everything here comes on a boat, and sometimes it's the wrong boat. Somebody in Ohio has my sofa. So this is what we've got, and we're going to be grateful.|Juice stand,Bowling alley,Flower shop,Diner,Aviary,Jazz club,Dance studio
rescue|Surf's up|kai: My friends were building this one, and then the surf came up. They said they'd be right back. That was in March.|L Dance studio,Diner,Juice stand
race|Cousins|leilani: I've got sixty-two cousins on this island, and every one of them says he can build. This one's got a truck, so we have to take him seriously.|leilani:Leilani's cousin
side|The old volcano|kai: It hasn't done anything for a very long time. The ground's all loose, though, and the wind comes over the edge like you wouldn't believe. Great view.
mark|The End of the Road|leilani: This is as far as you can go and still be home. So it ought to be a good one. Whale tank in it, and a flower shop on the very top. I'll make a lei for the building. // dolores: Twenty-five cities. I only ever planned on the one.|+Whale tank;Flower shop ! => leilani: You finished a whole country, and you've still got sand on your boots. Come and eat. Everybody's here. // dolores: I've been looking at the map. There's an awful lot of it left.
`, ca: `
= toronto | .28 | s3,3 | 0 | 0 | spire | snow
@ chow Mr. Chow|#ecc49c|#a8a29c|#7a2f3a|cap
@ ana Ana|#dca57c|#6b4a30|#c8453a|long
tall|Welcome to winter|chow: You're new, so I'll tell you how snow works. It lands on top, and it's heavy. If your top floor's sticking out when it comes, the whole building goes with it. // dolores: So when it's about to snow, put that floor right in the middle.
order|Game day|ana: My three boys play hockey, and I drive them to a rink an hour away at five in the morning. Build me a rink. And put the fries counter somewhere above it, because I've earned it.|Fries counter > Hockey rink
calm|Between stops|chow: I've driven the streetcar for thirty-four years and I've never spilled a passenger's coffee. My last shift's today, and the track goes right past your crane.
fixed|The storage locker|ana: We had to choose between the car and the garage full of stuff. The car won. So all of this needs to be gone before it snows again.|Syrup shack,Hockey rink,Tailor,Noodle bar,Dance studio,Arcade
rescue|One and a half condos|chow: They sold every apartment in this building before they'd finished building it. Then they stopped building it. My niece bought the fourth floor. There isn't a fourth floor.|R Studio flat,Fries counter,Penthouse
race|Overtime|ana: The dad from the other team builds houses. He's been telling everybody in the stands that he could do it faster. He's got no idea who he's talking to.|ana:the other team's dad
side|Wind off the lake, snow off everything|chow: There's a lot by the water where it snows a little bit all day long. Every floor, some more snow. I wouldn't do it, but I also wouldn't have taken that job in 1989, and look how that went.
mark|The Needle and Thread|ana: This city loves a tall skinny building. So let's have one with something in it. Hockey rink, and a penthouse on the very top, so my boys can see every other rink in town.|+Hockey rink;Penthouse ! => chow: I can see it from every stop on my old line. I rode the whole thing this morning, just to check.

= niagarafalls | .29 | s4,3 | 0 | 0 | falls | snow
tall|Bring a raincoat|chow: I retired on Friday, and I've come here for a rest. Nobody told me how loud it was. Get me up over the noise, would you?
calm|The tightrope|ana: There's a man walking across the falls on a rope right now. I don't know why. I don't think he does either. But he's halfway, so let's not startle him.
order|Honeymoon suite|chow: Everybody comes here to get married. Put a family flat right on top of a flower shop, and they'll have a whole life sorted out in one building.|Family flat ^ Flower shop
rescue|Spray damage|ana: The falls froze last winter, and all the spray froze onto this. You should've seen it. It looked like a wedding cake. Then it melted, and now it looks like that.|L Flower shop,Arcade,Hockey rink
fixed|The souvenir warehouse|chow: I asked for one postcard, and somehow I've bought the shop. There's no refund. My wife isn't speaking to me.|Syrup shack,Cinema,Flower shop,Haunted hotel,Log cabin,Juice stand
race|The other side of the river|ana: There's another country over there, and they're building too. It's friendly. It's very friendly. But I've got my jersey on.|ana:the other side
side|Right on the edge|chow: There's a bit of rock that hangs over the water. I stood on it. I got a photo, and then I got off it very quickly.
mark|The Barrel|ana: People used to go over the falls in a barrel. I'd like to give them something better to do. Roller coaster inside, and a cinema somewhere above it, for anybody who'd rather sit down.|Cinema > Roller coaster => chow: I came here for some peace and quiet, and now there's a roller coaster. Do you know, I've been on it nine times.

= ottawa | .29 | s3,3 | 0 | 0 | gothic | snow
tall|Both official languages|ana: My sister works for the government here. The form for this was forty pages long, and then it was forty pages long again in French. You're approved twice.
order|Skate to work|ana: In the winter the canal freezes and everybody skates to the office. So we need somewhere to get warm. Syrup shack right on top of the newsroom, and they can pour it down the stairs.|Syrup shack ^ Newsroom
fixed|The gift shop of state|ana: Every time somebody important visits, they bring a present. Nobody knows what to do with them. My sister's been putting them in a hallway.|Beaver lodge,Wizard's study,Tailor,Meteorite museum,Aviary,Syrup shack
calm|Question time|ana: They're all shouting at each other in there, which is normal. But if the ceiling moves, they'll blame each other for it, and then we'll be here until spring.
race|Coalition|ana: Two ministers each promised a building by the same date. My sister works for the one who's behind. She's the one who told me to call you.|ana:the other minister
rescue|Studied to death|ana: They put up three floors, and then they held a study to find out if they should. The study took six years. It says yes.|R Newsroom,Log cabin,Print shop
side|Out on the ice|ana: They'll let you build on the canal as long as it's off by April. It's flat, I'll give it that. It's also ice, and it's snowing all day.
mark|The Peace Lodge|ana: They want something everybody can agree on. It took all winter, and the only thing nobody argued with was beavers. Beaver lodge in there, and a clock works somewhere above it.|Clock works > Beaver lodge => ana: They voted to say thank you. It was very close.

= montreal | .3 | s3,3.2 | 0 | 0 | rows | snow
@ sylvie Sylvie|#f0c6a2|#2a2426|#3a4a6b|short
tall|The stairs are outside|sylvie: In this city we put the stairs on the outside, where it snows. Nobody can tell you why. Please put mine on the inside, and make it tall.
order|Bagels at three in the morning|sylvie: My bakery never closes. People come straight from the jazz club, so put the bakery right under it. They should be able to find me with their eyes shut.|Jazz club ^ Bakery
calm|The soufflé|sylvie: It's in the oven. It's for a critic, and he's already here, and he's already unhappy. If you drop something, I lose my soufflé and he wins.
race|Two bakers|sylvie: There's another baker on the next street. He says his bagels are older than mine. That's nothing to boast about in a bagel. Now he's building too.|sylvie:the other baker
fixed|The first of July|sylvie: Here, everybody moves house on the same day. The whole city. It's madness, and this is what was left on my sidewalk at the end of it.|Dance studio,Studio flat,Fries counter,Flower shop,Fancy restaurant,Jazz club,Tailor
rescue|The philosopher's house|sylvie: My neighbor says a building doesn't need to be straight, because what is straight? He's a philosopher. I'd still like you to fix it. I live next to it.|L Bakery,Print shop,Fries counter
side|Up the mountain|sylvie: It isn't really a mountain. We only call it that so we can complain about walking up it. But it does snow more up there, I'm not making that up.
mark|The Long Night|sylvie: I want one building where you can eat, dance and eat again without putting your coat on. Dance studio, with a fries counter somewhere above it. At four in the morning, nobody wants a salad.|Fries counter > Dance studio => sylvie: It's perfect. I've found four things wrong with it, but that's because I like it.

= quebeccity | .31 | s3,3.2 | 0 | 0 | chateau | snow
@ laurent Laurent|#efc4a0|#e8e2da|#8a5a3c|cap
tall|Four hundred winters|laurent: This city's been here for four hundred winters, and every one of them was worse than the last. That's what my grandfather said, and I say it too. Build it strong.
calm|The ice palace|laurent: I've carved a whole castle out of ice. It has a tower, and a throne, and a small duck. If the ground shakes, I lose the duck.
order|Sugar season|laurent: When the sap runs, we eat outside in the snow. I'd like a syrup shack, and it has to be somewhere above a log cabin, so the smell goes up and the heat goes up after it.|Syrup shack > Log cabin
fixed|The winter carnival|laurent: The carnival's finished. They've taken down the lights, and they've left me with the rest of it. I'm the only man in the city with a big enough sled.|Hockey rink,Log cabin,Syrup shack,Dance studio,Fries counter,Popcorn factory
rescue|My first castle|laurent: I built this when I was young, out of snow. Then I thought, why not use real floors? Well. Now you can see why not.|R Log cabin,Haunted hotel,Hockey rink
race|The uphill battle|laurent: My brother lives in the lower town, and I live in the upper town. We haven't agreed since 1974. He says he can build higher, from lower down. We'll see.|laurent:Laurent's brother
side|On the old wall|laurent: There's a wall around the city to keep out armies. It doesn't keep out the snow. There's a flat part on the top where they used to put a cannon. You could put a tower there.
mark|The Winter Castle|laurent: I've made ninety castles, and every one of them was gone by April. I'd like one that stays. Haunted hotel in it, because every good castle has a ghost, and the northern lights on the very top.|+Haunted hotel;Northern lights room ! => laurent: It's April. I went out this morning, and it was still there. I stood and looked at it until my coffee was cold.

= halifax | .32 | s4,3 | 0 | 0 | harbor | snow
@ macleod Captain MacLeod|#e6b48c|#b5542f|#2f4a73|cap
tall|Up from the docks|macleod: I've spent thirty years at sea looking back at this town, and there's nothing to look at. Give me something I can see from the boat.
order|The lobster supper|macleod: I catch them, and my wife cooks them. She wants a fancy restaurant. I want a fishing view, so put a whale tank somewhere under it. That's the closest you'll get on a street.|Fancy restaurant > Whale tank
calm|Ship's cat|macleod: The ship's cat had kittens in the crane. They're about an hour old. I don't get soft about much, but go easy, all right?
race|Before the tide|macleod: There's a crew across the harbor that says they'll be done before the tide turns. I know those fellas. They've never been on time for a tide in their lives.|macleod:the crew across the harbor
rescue|Came in on a storm|macleod: This washed up on Sunday. I don't know who it belongs to, and nobody's come asking. It's mine now, I suppose, so I'd like it straight.|L Whale tank,Dentist,Pizza kitchen
fixed|Cargo with no name|macleod: It's been sitting on the dock since October. There's a label on it, but a gull ate the important half.|Cat hotel,Whale tank,Juice stand,Newsroom,Hockey rink,Grandma's parlor
side|The outer rocks|macleod: There's a rock a mile out with nothing on it but birds. I lost an argument once, and that's why I've got to ask you. Say no if you like.
mark|The Harbor Mother|macleod: I want a light up there for anybody who's late getting home. Print shop, so the news gets out when they're in, and the greenhouse on the very top, lit up all night.|+Print shop;Greenhouse ! => macleod: I came in late last night, on purpose. I just wanted to see it from out there. You did a good job. That's all I'll say.

= charlottetown | .32 | s4,3 | 0 | .1 | harbor | snow
@ flora Flora|#f2cdb0|#cfc0a0|#d986a8|long
tall|Red dirt|flora: You'll want to wipe your feet. The dirt's red here, and it gets into everything, and it's soft as butter when it's wet. Watch that she doesn't lean.
order|Fries, obviously|flora: I grow potatoes. My father grew potatoes. So I want a fries counter, and a family flat right on top of it, and I'll never need to go outdoors again.|Family flat ^ Fries counter
fixed|The church picnic|flora: It rained on the picnic, so we took everything indoors, and now the reverend would like his church back.|Bakery,Juice stand,Dance studio,Popcorn factory,Flower shop,Fries counter,Beehives
calm|Prize potato|flora: See that? It's the biggest potato on the island, and the judge is coming at four. It's balanced on a fence post, because that's how it looks best.
rescue|My brother's half|flora: My brother and I split the land, and we split the building. This is his half. I'm not going to say anything about it. I'm just going to let you look.|R Fries counter,Family flat,Greenhouse
race|The county fair|flora: There's a ribbon for the best building this year. Mrs. Gallant's won every ribbon there is, and she doesn't even say thank you anymore.|flora:Mrs. Gallant
side|Out past the lighthouse|flora: The very end of the island's all sand, and the sand keeps moving. My great-uncle built a shed out there. We think it's in the sea now, and doing well.
mark|The Long Table|flora: I'd like everybody on the island to sit down to supper in the same building. Fancy restaurant in it, but not too fancy, and my greenhouse somewhere above.|Greenhouse > Fancy restaurant => flora: A hundred and forty people came. We ran out of chairs, and then we ran out of potatoes. I didn't know that could happen.

= stjohns | .33 | s3,3.2 | 0 | 0 | harbor | snow
@ bridie Bridie|#f2cdb0|#c4553f|#e0b43a|long
tall|Every color there is|bridie: All the houses here are different colors, so the sailors can find their own one in the fog. Make ours tall, and I'll paint it something nobody can miss.
calm|Kitchen party|bridie: There are thirty people dancing in a kitchen downstairs, and the floor's already bouncing. If you start bouncing as well, we'll all be in the basement.
order|A bit of music|bridie: I play the fiddle, so I need a jazz club. It's the closest thing you've got. And a bakery somewhere under it. Nobody can dance on an empty stomach, they only think they can.|Jazz club > Bakery
race|First to see the iceberg|bridie: An iceberg's coming past on Thursday. My cousin's building a place to watch it from, and she's selling tickets. I want to sell tickets!|bridie:Bridie's cousin
fixed|Things that floated in|bridie: You'd be amazed what the sea brings you. My whole living room came off a beach. This lot was there this morning, and the tide wants it back by six.|Dentist,Jazz club,Whale tank,Log cabin,Flower shop,Arcade
rescue|The crooked house|bridie: It was built by a man who'd spent forty years on a boat. He said it felt wrong if the floor wasn't tipping. He's moved out now, so could you fix it?|L Jazz club,Cat hotel,Bowling alley
side|The edge of everything|bridie: This is as far east as you can get. After that rock it's just water until Ireland. The weather gets here first, and it's always in a mood.
mark|The Fiddler|bridie: I want to hear music in every room, all the way up. Jazz club, and a dance studio right on top of it, so they can feel it in their feet.|Dance studio ^ Jazz club => bridie: They were still dancing at seven this morning! The mayor fell asleep in a chair, and he's still got his shoes on the wrong feet.

= thunderbay | .33 | s3,3.3 | 0 | 0 | lake | snow
@ pete Ranger Pete|#7a4a30|#a8a29c|#4f7a4a|cap
tall|The sleeping giant|pete: That long hill across the water is a giant, lying on his back. That's the story, anyhow. Build as high as you like, but keep the noise down.
order|Room for the beavers|pete: I've got a family of beavers that's been living in the parking lot. They need a proper lodge, and I need my log cabin somewhere above it, so I can keep an eye on them.|Log cabin > Beaver lodge
calm|Moose on the road|pete: She's standing right next to your crane with a calf. If she stays calm, we stay calm. If she doesn't, I'll be up that tree, and you'd better be up the one next to it.
fixed|The grain boat|pete: A boat got stuck in the ice, and they had to empty it to get it moving. So now I've got a forest with a bowling alley in it.|Bowling alley,Log cabin,Beehives,Syrup shack,Cinema,Beaver lodge
rescue|Chewed|pete: I want to be fair to the beavers. They didn't knock it down. They just took the parts they liked.|R Beaver lodge,Bakery,Cinema
race|The lumber camp|pete: The lumber camp over the ridge says they'll have a tower up before mine, out of real logs. They're good with logs. They're not so good with up.|pete:the lumber camp
side|Out on the lake ice|pete: The lake makes its own snow. I've been a ranger for thirty-one years, and I still don't like the look of it. It'll come down on every floor.
mark|The Fire Tower|pete: I've watched for fires from a wooden box on sticks since I was a young man. I'd like a better one. Beavers at the bottom somewhere, and a newsroom on the very top, so I can call it in.|+Beaver lodge;Newsroom ! => pete: I can see a hundred miles of trees from up there. I counted some of them. It was a nice afternoon.

= winnipeg | .34 | s3,3.3 | 0 | 0 | prairie | snow
@ amrit Amrit|#b97a50|#1f1a1f|#7a5a3c|cap
tall|Minus forty|amrit: It's minus forty today. That's the same in both kinds of degrees, which is the only nice thing about it. If you drop a glove, just let it go.
order|Halfway across the country|amrit: I drive a truck from one side of the country to the other, and this is the middle. I'd like a diner here. I know, I know, it's the other country that has diners. A noodle bar, then, with an arcade right on top of it.|Arcade ^ Noodle bar
calm|Three days' sleep|amrit: There are nine truck drivers asleep in that parking lot. Each one of them's been awake since Vancouver. I'd count it as a personal favor.
fixed|Unloading|amrit: I've got a full truck, and the address on the paperwork is a field. I phoned them. They said yes, it's the field. So I'm giving it all to you.|Hockey rink,Noodle bar,Print shop,Family flat,Tailor,Syrup shack,Cat hotel
race|The long haul|amrit: There's another driver, Doug, who always gets everywhere before me. I don't know how he does it. Today I'd like him to get here and find me sitting down.|amrit:Doug
rescue|Spring thaw|amrit: The ground freezes, and then it melts, and then it freezes again. This poor building's been through eleven of those. You'd lean too.|L Noodle bar,Arcade,Fries counter
side|The windiest corner|amrit: There's a corner downtown that's famous for being the coldest one in the country. People take pictures of themselves there. Quick ones.
mark|The Halfway House|amrit: I want every driver who comes through here to have somewhere warm to stop. Noodle bar, and a family flat somewhere above it, with the heat turned up as high as it goes.|Family flat > Noodle bar => amrit: There are forty trucks parked outside, and Doug's making the tea. He got here second.

= regina | .34 | s4,3.3 | 0 | 0 | prairie | snow
tall|Flat as a table|amrit: It's so flat here that if your dog runs away, you can watch him go for three days. So anything you build's going to be the tallest thing around.
calm|Counting sheep|amrit: My friend's got four hundred sheep behind this lot. He's counting them, and he's got as far as three hundred and six. Please don't make them move.
order|The general store|amrit: There's one shop for sixty miles, and it has to have everything. Put a bakery in there, and a tailor somewhere above it, and we'll work out the rest as we go.|Tailor > Bakery
rescue|The wind break|amrit: They put this up to stop the wind. The wind won. To be honest with you, it wasn't close.|R Tailor,Bakery,Popcorn factory
fixed|The auction|amrit: I scratched my nose at an auction. That's all I did. Now I own a roller coaster.|Roller coaster,Bakery,Beehives,Hockey rink,Flower shop,Log cabin
race|Harvest time|amrit: Two farms, two barns, and they've both got a bet on. The losing farm has to cook for everybody, and I've eaten there, so please win.|amrit:the other farm
side|Nothing in the way|amrit: There isn't one tree between here and the mountains. When the snow comes, it comes sideways, and it doesn't stop to ask.
mark|The Exclamation Mark|amrit: On this whole flat line of a place, I'd like there to be one thing sticking up. Popcorn factory in it, and a penthouse on the very top. You'll be able to see tomorrow from there.|+Popcorn factory;Penthouse ! => amrit: I saw it from the road an hour and a half before I got to it. I talked to it the whole way.

= saskatoon | .35 | s3,3.3 | 0 | 0 | bridges | snow
@ mary Mary|#c98a5e|#4a4040|#6b4a8a|long
tall|Under a big sky|mary: I teach school here, and I tell my students to look up. There's more sky in this place than anywhere else. Give us a good place to look from.
order|The reading room|mary: My students will read anything if there's a beaver nearby. I've tested this. Beaver lodge, and a print shop right on top of it, please.|Print shop ^ Beaver lodge
calm|Exam week|mary: They're all writing their exams, and it's the first quiet I've had since September. I'd like it to last until three o'clock.
race|The other school|mary: The school across the river's building an observatory. We're too polite to call it a race. I've told my students it isn't a race. They're outside making signs.|mary:the other school
fixed|The lost property box|mary: Thirty years of things my students left behind. I don't know how somebody forgets a dance studio, but her mother says she'd forget her own head.|Dance studio,Tailor,Wizard's study,Beaver lodge,Arcade,Juice stand
rescue|The science project|mary: This got a very good mark for ideas. It got a different mark for building.|L Print shop,Wizard's study,Northern lights room
side|The snow day|mary: They've closed the school, the roads and the airport. So all my students are free to come and watch you. They've brought snacks.
mark|The Star Classroom|mary: My grandmother taught me the names of the stars, and they aren't the ones in the books. I'd like to teach them up where you can see. Wizard's study will do for a classroom, and the northern lights on the very top.|+Wizard's study;Northern lights room ! => mary: I didn't have to teach anything last night. They all just lay down and looked. It was my best class in thirty years.

= edmonton | .35 | s3,3.4 | 0 | 0 | glass | snow
tall|Inside is better|mary: In this city they built a mall so big that it has a beach in it. That's how much people here want to stay inside. So put plenty of inside in this one.
fixed|The mall closed early|mary: My cousin runs one end of the big mall, and she's clearing it out. She asked if I wanted a few things. We don't agree on what a few is.|Roller coaster,Whale tank,Arcade,Fries counter,Tailor,Bowling alley
order|Warm feet|mary: I want a hockey rink for the kids, and a greenhouse somewhere above it for the rest of us. You'd be amazed what one green leaf does for a person in February.|Greenhouse > Hockey rink
calm|The storyteller|mary: My uncle's telling a story down in the lobby. He started on Tuesday. He's just come to the quiet part, and nobody's breathing.
rescue|Frozen stiff|mary: They poured the base in January, and it never set. It only froze. Everybody was very pleased with it until about the middle of April.|R Hockey rink,Greenhouse,Tailor
race|Battle of the cousins|mary: My cousin at the mall has heard about your tower, and she's putting one up in the food court. Indoors. I can't decide if that's cheating.|mary:Mary's cousin
side|The river valley|mary: There's a hill here that everybody sleds down. At the bottom there's a lot nobody's ever wanted, because of the sleds. It gets all the snow from the top as well.
mark|The Winter Garden|mary: I'd like somewhere people can go in January and remember what summer was. Whale tank, and a greenhouse right on top of it, so there's always warm water running underneath.|Greenhouse ^ Whale tank => mary: There's a woman who comes every day and sits by the tomatoes. She's brought a deck chair.

= calgary | .36 | s4,3.4 | 0 | 0 | peaks | snow
@ tuck Tuck|#dca57c|#b9954a|#2f9a9a|cap
tall|Hold on to your hat|tuck: I ride bulls in the summer and I ski in the winter. Mom says I ought to get a job where I don't fall off anything. So how high are we going?
order|Pancake breakfast|tuck: Every July the whole city has pancakes in the street. I don't want to wait for July. Syrup shack, and a dance studio somewhere under it, to work it off.|Syrup shack > Dance studio
race|Eight seconds|tuck: My buddy Cole says he can stay on a bull longer than me, and he can. So I said, well, I bet I can build a tower faster. I don't know why I said that.|tuck:Cole
rescue|Bucked off|tuck: Yeah, that was me. I thought you just put them on top of each other. Nobody told me they had to be over each other.|L Dance studio,Hockey rink,Syrup shack
calm|The bull next door|tuck: He's called Buttercup, and he weighs two thousand pounds. He's fast asleep on the other side of that fence. It's not a great fence.
fixed|Rodeo's over|tuck: They're packing up the rodeo, and I said I'd take care of it. I meant I'd call somebody. You're who I called.|Popcorn factory,Fries counter,Dance studio,Basketball court,Syrup shack,Tailor
side|The warm wind|tuck: Once in a while a warm wind comes over the mountains, and all the snow goes at once. This isn't one of those days. This is the other kind.
mark|The Saddle|tuck: I want the best seat in the whole west. Hockey rink in it for the winter, and a log cabin on the very top, where I can put my feet up. I've broken most of them.|+Hockey rink;Log cabin ! => tuck: I didn't fall off it! I went all the way up and all the way down, and I didn't fall off once. Mom's going to be so happy.

= banff | .37 | s2,3 | 0 | 0 | peaks | snow
tall|Fresh powder|tuck: It snows here every other day, and that's the best thing in the world, unless you're trying to build something. What are you up to this week?
calm|Avalanche country|tuck: See all that snow up there? If you make a loud noise, it comes down here. I know that because I yodeled once. I've said I'm sorry.
order|After the slopes|tuck: When you come in off the mountain, you want two things. A log cabin with a fire, and a pizza kitchen right underneath it. Warm feet and pizza. That's my whole plan for life.|Log cabin ^ Pizza kitchen
fixed|Left on the chairlift|tuck: People drop all kinds of stuff off the chairlift. Gloves, mostly. Poles. One guy dropped a haunted hotel, and I've got a lot of questions about him.|Haunted hotel,Log cabin,Penthouse,Noodle bar,Syrup shack,Studio flat
rescue|Wrong side of the hill|tuck: The sun only hits one side of this valley. So one side melted and the other side didn't. I learned that in school, and then I learned it again just now.|R Log cabin,Pizza kitchen,Penthouse
race|Downhill|tuck: There's a ski team from Austria, and they're really good at everything. They're building, too. They've got matching jackets. We don't have matching anything.|tuck:the ski team
side|The glacier|tuck: I know a flat spot way up on the ice. It moves about a foot a year, so if you're quick, you won't even notice. It does snow the whole time, though.
mark|The Top Station|tuck: I want a place at the top where you can get warm before you go back down. Northern lights room in it, and a fancy restaurant somewhere above that, for people who bring their parents.|Fancy restaurant > Northern lights room => tuck: My mom came. She had the soup. She says she still wishes I'd been a dentist, but she gets it now.

= vancouver | .38 | s5,2.6 | 0 | .12 | fjord | green
@ hana Hana|#ecc49c|#2a2426|#d98aa0|long
tall|Rain, mostly|hana: It doesn't snow very much here. It rains, and then it rains some more, so the ground gets soft. But once in a while it does snow, and the whole city stops and stares at it.
order|The cherry trees|hana: I look after the cherry trees, and there are forty thousand of them. I'd like a flower shop, and a noodle bar somewhere under it. I go through a lot of soup in the spring.|Flower shop > Noodle bar
calm|Blossom day|hana: They only stay open for about four days, and today's the best one. If you bump the trees, it'll all come down at once, and there'll be a lot of sad photographers.
race|The film crew|hana: They're making a movie about New York here. They always do that. They're putting up a tower, and it's only a front with sticks behind it, but they're quick.|hana:the film crew
rescue|Root trouble|hana: They built right on top of a tree. You can't win against a tree. It doesn't get angry, it just keeps on growing.|L Flower shop,Noodle bar,Aviary
fixed|The seawall sale|hana: It's a rummage sale for the garden club, and nobody came, because it was raining. I can't carry it all home on my bicycle. I tried.|Greenhouse,Aviary,Tailor,Flower shop,Meteorite museum,Noodle bar,Beaver lodge
side|The big cedar|hana: There's a clearing where a very old tree used to be. The ground's all moss and it goes down a long way. Please be kind to it.
mark|The Garden Tower|hana: I'd like to grow something on every floor. Start me off with an aviary, for the birds to carry the seeds, and put the greenhouse on the very top. The rain can do the rest.|+Aviary;Greenhouse ! => hana: Something's growing out of the fourteenth floor, and I didn't plant it. I think that means it's working.

= victoria | .38 | s5,2.8 | 0 | .1 | gothic | green
tall|Tea at four|hana: My aunt lives on this island, and she has tea at four o'clock every day. She'd like you to be finished by then. She says it isn't a rule. It's a rule.
calm|The bone china|hana: My aunt's put out the good cups. There are twelve of them, and they're so thin that you can see your fingers through them. She's watching you through the curtain.
fixed|The garden club's other sale|hana: We had another sale, on this island, and it rained again. My aunt says it's a sign. I said of what? She said, of Vancouver.|Flower shop,Bakery,Cat hotel,Beehives,Clock works,Greenhouse,Grandma's parlor
order|Whales before lunch|hana: You can see whales from here, if you're patient. My aunt isn't. So let's have a whale tank, and grandma's parlor right on top of it, and she won't even have to get up.|Grandma's parlor ^ Whale tank
race|The hedge|hana: The man next door grew his hedge eleven feet tall to block my aunt's view. He says it's the law that he can. So we're going over it.|hana:the man next door
rescue|Left in the rain|hana: My cousin started this, and then he went in to get an umbrella. That was two winters ago. He's all right, he just found something good on TV.|R Grandma's parlor,Bakery,Whale tank
side|The very tip|hana: There's a garden right at the bottom of the island, where the road stops. It's beautiful and it's very, very wet. My aunt says no. I say we don't tell her.
mark|The Tea Tower|hana: My aunt would like to have everybody to tea. I asked her how many, and she said everybody. Bakery in there, and grandma's parlor on the very top, with the good cups.|+Bakery;Grandma's parlor ! => hana: She didn't say she liked it. She poured you a second cup, though, and I've never seen her do that.

= whitehorse | .4 | s2,3.4 | 0 | 0 | peaks | snow
tall|North of nearly everything|pete: I came up here to retire, and then I got bored by lunchtime. It snows a lot, and it's quiet. You've got the whole place to yourself.
order|A warm place for the dogs|pete: I've got eleven dogs now. I only went in for one. They need a cat hotel, and don't look at me like that, it's the only kind they had. Put the log cabin somewhere above it.|Log cabin > Cat hotel
calm|Under the ice|pete: There's a bear asleep in that hill. He went in around October, and he's not due up until the spring. I'd really like to keep to his schedule.
rescue|Gold fever|pete: Some fella dug a great big hole next to this, looking for gold. He didn't find any. He found out what holds up a building, though.|L Cat hotel,Family flat,Beaver lodge
fixed|The last truck north|amrit: It's me! I drove four days to get here. They told me it was the end of the road, and it really is, it just stops. Here's everything I had left.|Northern lights room,Cat hotel,Bakery,Log cabin,Hockey rink,Syrup shack,Juice stand
race|Mercer goes north|mercer: I was told there was gold up here. There isn't. So I'm building a hotel, and I'll tell everybody there is. // pete: Son, I've met bears I liked better.|mercer
side|The longest night|pete: In December it's dark for nineteen hours a day, and the snow doesn't wait for the light. Bring a lamp. Bring two.
mark|The Last Light|pete: I want somebody way out in the dark to be able to look up and know which way home is. Log cabin in the middle with a fire going, and the northern lights on the very top, in case the real ones are late. // dolores: They're never late, Pete. You just have to wait for them.|+Log cabin;Northern lights room ! => pete: They came out last night, the real ones, right over the top of yours. I couldn't tell you where one stopped and the other started. // dolores: That's two countries. There's a postcard here from Mexico City, and it's got a question mark on it. Just a question mark.
`, mx: `
= mexicocity | .3 | k4 | 0 | 0 | plaza | south
@ licha Licha|#a9683f|#1f1a1f|#e58fa8|bun
@ beto Don Beto|#b97a50|#a8a29c|#a9cfe0|cap
tall|Built on a lake|licha: You've got my postcard? Good. This whole city's sitting on an old lake, and it's still sinking. My stall used to have three steps up to it. Now it has one. // dolores: So when it's about to go down, give it something light.
order|Lunch for the whole street|licha: I've sold tacos on this corner for twenty-six years. I want my taco stand, and a family flat somewhere above it, so my kids can shout down when they're hungry. They do it anyway.|Family flat > Taco stand
calm|The organ grinder|beto: There's an old fellow downstairs playing the organ, and he only knows the one song. He's nearly at the end. If you startle him, he'll start again from the beginning.
fixed|Under the market|licha: They opened up the floor of the market, and there was another market underneath. Same stalls and everything. So now I've got two of it all, and I only need one.|Taco stand,Hat maker,Piñata workshop,Tailor,Bakery,Cinema
rescue|The leaning neighbor|beto: See that one? My cousin lives there. He put a marble on the kitchen floor in 1988, and it's never once stopped on its own.|R Hat maker,Bakery,Newsroom
race|Two taquerías|licha: There's a man across the street who says his are better. I tried one. It was all right. I didn't tell him that, and don't you tell him either.|licha:the man across the street
side|The softest lot in the city|licha: There's a corner where the sidewalk's lower every time I look. Nobody'll build there. It goes down with every single floor, and I'd love to see somebody's face if you managed it.
mark|The Floating Market|licha: I want something up there that isn't going anywhere. My taco stand inside, and a mariachi stage on the very top, so they can hear us all the way to the airport.|+Taco stand;Mariachi stage ! => licha: I measured it this morning. It's gone down a little. So has everything else, so we're still the tallest!

= puebla | .31 | k4 | 0 | 0 | volcano | south
@ tono Toño|#c98a5e|#2a2426|#e8793a|short
tall|The mountain smokes|tono: That volcano smokes every morning, and so does my kitchen. We've got a lot in common. Build me something taller than my chimney!
calm|Twenty-two ingredients|tono: This sauce has twenty-two things in it, and I've been stirring since yesterday. I can't stop and I can't spill. Scratch my nose for me, would you? No, no, keep building.
order|The kitchen upstairs|tono: I want a bakery right on top of a fancy restaurant. The bread comes down the stairs still hot, and it gets to the table before the people do.|Bakery ^ Fancy restaurant
rescue|Too much sauce|tono: My brother-in-law built this, and he cooks the same way. He never measures anything. You can taste it, and now you can see it.|L Bakery,Tailor,Fancy restaurant
fixed|A tile for every wall|beto: My sister's moving out of a house with nine thousand painted tiles in it. She's only leaving the big things. I said I'd take them. I didn't know how big.|Hat maker,Bakery,Cave pool,Grandma's parlor,Dance studio,Juice stand
race|The cook-off|tono: There's a chef on the other side of the square who says I put too much chocolate in. Too much chocolate! I don't even know what that means.|tono:the chef across the square
side|At the foot of the volcano|tono: There's a field of ash out there, very soft, very cheap. You take a step and your shoe stays behind. I've lost three pairs.
mark|The Big Table|tono: Everybody in this city ought to be able to eat at the same time. Fancy restaurant, with a taco stand somewhere above it, for when they're still hungry afterward.|Taco stand > Fancy restaurant => tono: I fed six hundred people! Then I sat down, and somebody brought me a sandwich. I nearly cried.

= veracruz | .32 | k4 | 0 | 0 | fort | tropic
@ chava Chava|#b97a50|#1a1a1f|#2a2a33|short
tall|Right off the boat|chava: Everybody who ever came to this country came in right here, and somebody was always playing when they did. I'd like that to be me. Give me some height!
order|Play it louder|chava: I need a mariachi stage somewhere above a noodle bar. People clap harder when they've had soup. I don't know why, but I've been doing this for eleven years, and it's true.|Mariachi stage > Noodle bar
race|Two trumpets|chava: The band down the pier's building their own stage. They've got two trumpets. I've got one trumpet, but he's very, very loud.|chava:the other band
calm|Domino night|beto: I've got four friends down there who've been playing the same game of dominoes since noon. Nobody's allowed to bump the table. Ernesto says he's winning. He's always saying that.
fixed|The storm sale|chava: A storm took the roof off a warehouse, so the man's selling it all by the kilo. I only went in for guitar strings.|Mariachi stage,Juice stand,Cat hotel,Taco stand,Newsroom,Bakery
rescue|Salt in the walls|beto: They mixed the cement with seawater to save some money. It did save them some money. About a month of it.|R Juice stand,Noodle bar,Cinema
side|The old fort's sandbar|chava: There's a fort out there that pirates used to attack, and it's sinking, too. I'd say that's the pirates' problem now, but I've told a girl I can play a concert next to it.
mark|The Bandstand|chava: I want a building people can dance in on every floor. Mariachi stage, and a dance studio right on top of it. They'll feel the trumpet in their shoes!|Dance studio ^ Mariachi stage => chava: We played until four in the morning. She came! She danced with the trumpet player. It's all right. He's a nice guy.

= oaxaca | .33 | k3 | 0 | 0 | plaza | south
@ elena Elena|#c98f66|#2a2426|#3f6a4a|bun
@ cuca Doña Cuca|#7a4a30|#ece6de|#3a4f7a|bun
tall|Room for the big ones|elena: I paint wooden animals, and they keep getting bigger. The last one was a giraffe with wings. I can't get it out of the front door, so I'd like some higher ceilings.
calm|Sixty little foxes|elena: I've got sixty little foxes drying on a shelf. They're all the wrong color, but they're beautiful. Just don't shake anything until they're dry, please.
order|Worth the climb|cuca: I sell chocolate, and I'm eighty-four. I don't go up stairs for nothing. Put a bakery in there, and a butterfly garden somewhere above it, and I'll think about it.|Butterfly garden > Bakery
fixed|The festival's over|elena: We built all of this for the parade. Nobody planned what would happen to it the day after. That was my job, as it turns out.|Piñata workshop,Hat maker,Tailor,Butterfly garden,Dance studio,Flower shop,Taco stand
rescue|My first studio|elena: I built it myself. I was nineteen, and I thought straight lines were boring. I still do, but the rain comes in.|L Bakery,Butterfly garden,Print shop
race|Who's older|cuca: There's a woman on the next street who says she's been selling chocolate longer than me. She's eighty-one. I know she is, I was at her baptism. Build mine first.|cuca:the other chocolate lady
side|Below the old tombs|cuca: My grandmother told me not to dig on that hill, and I never have. You won't be digging. You'll only be putting something very heavy on top. She never said anything about that.
mark|The House of Colors|elena: I'd like to paint a whole building, inside and out, with everybody helping. Piñata workshop for the paper and the glue, and the greenhouse on the very top, for the light.|+Piñata workshop;Greenhouse ! => elena: Every kid on the street painted a piece of it. There's a purple dog on the eighth floor that I'd give anything to have thought of.

= campeche | .34 | k4 | 0 | .1 | fort | tropic
@ rubio Señor Rubio|#c9a97c|#b9b5ae|#7a3f6a|short
tall|Safe behind the wall|rubio: I sell insurance. I've seen what can go wrong. This town has a wall all the way around it, to keep out pirates, and I still don't sleep very well.
fixed|The claims office|rubio: These are all things people said were destroyed. They weren't. They were in a shed. I'd be grateful if you could put them somewhere I can count them.|Dentist,Hat maker,Print shop,Cave pool,Juice stand,Cat hotel
calm|Paperwork|rubio: I've got nine hundred forms laid out on that floor, in order. There's no wind, thank goodness. Please don't make any.
order|Nothing above the kitchen|rubio: I don't like kitchens. They catch fire. If we have to have a pizza kitchen, then I want a dentist right on top of it. Nobody's ever started a fire at the dentist's.|Dentist ^ Pizza kitchen
race|The pirate|rubio: There's a man here who dresses as a pirate for the tourists. Now he's putting up a tower. He doesn't have a permit, he has a parrot. I've never wanted to beat anybody before.|rubio:the pirate
rescue|I told them so|rubio: I said this would happen. I wrote them a letter. They've framed it, and it's hanging on the wall in there, and it's crooked as well.|R Dentist,Hat maker,Pizza kitchen
side|Outside the wall|rubio: You want to build out there? On the mud? Past the wall? I can't insure that. I can't even look at it. I'll hold your coat.
mark|The Safe House|rubio: I'd like to build one thing in my life that I don't have to worry about. Clock works, so it's always on time, and a penthouse on the very top. Far, far away from everything.|+Clock works;Penthouse ! => rubio: I slept for nine hours. I thought something was wrong with me.

= merida | .34 | k3 | 0 | 0 | pyramid | tropic
@ itzel Itzel|#a9683f|#1f1a1f|#f3ead8|long
tall|Older than anybody|itzel: My people were putting up towers here when most places were still living in tents. So please don't be offended if my uncle comes and gives you some advice.
order|The water below|itzel: There are caves under us, all full of clear blue water. I'd like a cave pool, and a flower shop somewhere above it, so the petals can drift down.|Flower shop > Cave pool
calm|The snake at sunset|itzel: Twice a year the sun makes a snake out of shadows, and it goes all the way down the steps of the old pyramid. That's today, in about ten minutes. Gently, please.
rescue|My uncle's advice|itzel: This is what happened the last time my uncle gave somebody advice. He says they didn't listen properly.|L Flower shop,Cat hotel,Butterfly garden
fixed|The hammock maker|itzel: My neighbor's sold his shop, and he's gone to lie in one of his own hammocks. He says he isn't getting up until Thursday, so it's on us.|Tailor,Butterfly garden,Cave pool,Taco stand,Hat maker,Family flat
race|Uncle knows best|itzel: My uncle's going to show you how it's done. He's seventy-nine. He's brought a chair, a hat and eleven grandchildren, and he's only going to point.|itzel:Itzel's uncle
side|Over the sinkhole|itzel: The ground's as thin as an eggshell there, and there's a lake under it. People have known that for two thousand years. I've marked where not to step.
mark|The New Pyramid|itzel: I'd like to add one to the list. A cave pool with the water that's always been here, and a butterfly garden somewhere above it. Then my uncle can stop telling me about the old days.|Butterfly garden > Cave pool => itzel: He walked all the way around it twice. Then he said it was a bit narrow at the top. That's the nicest thing he's ever said about anything.

= cancun | .35 | k3 | 0 | .1 | deco | tropic
@ paco Paco|#7a4a30|#1a1a1f|#4fb0a8|curly
tall|It's all sand|paco: So this whole beach is, like, a really long sandbar with hotels on it. Nobody thinks about that too much. I try not to. How tall do you want to go?
calm|Do not disturb|paco: There's a guy asleep on a pool float down there. He's been out since breakfast. He's drifted around the pool four times. I'm kind of proud of him.
order|Swim-up|paco: I want a juice stand right on top of a whale tank. Then you get your drink, and you look down, and there's a whale. That's it. That's the whole idea.|Juice stand ^ Whale tank
race|Spring break|paco: The hotel next door has, like, forty guys and a speaker. They build really fast, and they don't measure anything. It's honestly kind of scary.|paco:the hotel next door
fixed|Left at the front desk|paco: You wouldn't believe what people leave in a hotel. Phones, sunglasses. Somebody left a cinema. They said they'd call about it.|Cinema,Juice stand,Cat hotel,Tailor,Dance studio,Taco stand
rescue|High tide|paco: I told them the beach moves. They said, no, the water moves. And I was like, okay, man. Anyway, here we are.|R Juice stand,Butterfly garden,Cat hotel
side|The far end of the sand|paco: There's a spot past the last hotel where you can't even leave a chair overnight. It's just gone in the morning. I've lost a lot of chairs.
mark|The Sunrise|paco: I get up at five every day to see the sun come up. I know, nobody believes me. I want a place for that. Juice stand in it, and a penthouse on the very top with the curtains open.|+Juice stand;Penthouse ! => paco: There were eighty people up there this morning, and nobody said anything. I didn't know people could be that quiet on vacation.

= acapulco | .36 | k3 | 0 | 0 | cove | tropic
@ marta Marta|#c98f66|#8a5a34|#e8793a|long
tall|I jump off things|marta: I dive off that cliff for a living. Thirty-five meters, straight down, twice on Saturdays. So when I say I'd like something high, I mean it.
race|The Perez brothers|marta: There are four of them, and they all dive, too. They've never let me forget that I hit the water sideways in 2019. It's a race, and I'd like to win it.|marta:the Perez brothers
order|Wait for the wave|marta: You have to jump when the wave's coming in, not when it's there. It's the same with lunch. Taco stand somewhere above a cave pool, and you don't eat until after.|Taco stand > Cave pool
calm|On the edge|marta: My little sister's up there for her first dive. She's been standing on the edge for twenty minutes. Nobody rush her, and nobody make a noise.
rescue|Sideways|marta: Oh, I know exactly how that feels. You lean a tiny bit at the top, and by the bottom it's a very big problem. Straighten it out, would you?|L Cave pool,Taco stand,Hat maker
fixed|The old hotel|beto: Movie stars used to stay in this hotel. I parked their cars. They're knocking it down on Monday, and I can't watch, so let's take the good parts with us.|Cinema,Penthouse,Fancy restaurant,Hat maker,Taco stand,Mariachi stage
side|The ledge|marta: There's a ledge halfway down the cliff. Everybody says it's crumbling. They've said that since I was nine, and I've only ever fallen off it once.
mark|The High Dive|marta: I want to go higher than anybody ever has. Cave pool at the bottom somewhere, please don't forget that part, and a dance studio on the very top, because I'll need to warm up.|+Cave pool;Dance studio ! => marta: I did it! I had my eyes shut the whole way down, so you'll have to tell me what it looked like.

= morelia | .37 | k3 | 0 | 0 | aqueduct | south
@ nacho Nacho|#a9683f|#1a1a1f|#3f8a4a|short
tall|The butterflies are coming|nacho: A million butterflies come here every winter! They fly all the way from Canada! I've counted four hundred so far. Can you make it really, really tall, so I can count faster?
order|A place to land|nacho: They need a butterfly garden. And my mom says I can't go up by myself, so there has to be a family flat somewhere under it, for her.|Butterfly garden > Family flat
calm|Don't even breathe|nacho: There's one on your crane! Don't move! If you move slow, it's okay. If you bump anything, they'll all go up at once, and I'll have to start counting again!
fixed|My whole class's stuff|nacho: We're doing a show about bugs, and everybody brought something. Mateo brought a bakery. It isn't even about bugs!|Beehives,Butterfly garden,Bakery,Piñata workshop,Flower shop,Roller coaster
race|Mateo's team|nacho: Mateo says his tower's going to be taller, and if he wins, I have to say that moths are better. Moths! Please, please, please don't let him win.|nacho:Mateo
rescue|We built a fort|nacho: Me and my cousins did this one. It was straight when we started! Then we all sat on the same side.|R Family flat,Butterfly garden,Beehives
side|Under the old arches|beto: They brought the water in over those arches for two hundred years, and every bit of it that leaked went into this lot. It's like standing on a cake. My grandson wants a tower on it, and I can't say no to him.
mark|The Butterfly Hotel|nacho: It's for when they get here and they're tired. Butterfly garden in it, and then flower shops and stuff, but the flower shop has to be on the very top, so they can see it from Canada!|+Butterfly garden;Flower shop ! => nacho: They came! They came! It was orange, the whole building was orange! I lost count at nine thousand, and I don't even care!

= guadalajara | .38 | k3 | 0 | 0 | plaza | south
tall|Where the music's from|chava: Mariachi music comes from right around here, so nobody in this town's impressed by my jacket. They've all got the jacket. I need something bigger.
calm|The wedding|chava: I'm playing at a wedding downstairs. She's walking in, he's crying, his mother's crying, and I'm a little bit crying too. Please don't drop anything until they've kissed.
order|A good hat|chava: You can't sing without a hat. You can try, but nobody'll pay you. Hat maker, and a tailor right on top of it, and I'll walk out the door looking like a million pesos.|Tailor ^ Hat maker
race|The horse riders|chava: There's a riding club here where they do everything standing up on the horse. They say they can build standing up as well. I believe them, and I'm worried.|chava:the riding club
fixed|The band broke up|chava: The guitar player's getting married, and the violin's going to law school. This is everything we owned. I said I'd keep it all together.|Mariachi stage,Tailor,Hat maker,Noodle bar,Arcade,Student digs
rescue|The high note|chava: My trumpet player held a note for forty-one seconds in there. We were all so proud. Then we heard the cracking.|L Hat maker,Tailor,Mariachi stage
side|Behind the tequila fields|tono: My cousin grows agave out there, and he's dug so many holes that the whole field's gone soft. He says it'll be fine. He says that about everything, and he's got nine fingers.
mark|The Serenade|chava: I want to sing from so high up that the whole city thinks it's for them. Hat maker inside, and the mariachi stage somewhere above it. I'm not going up there without a hat.|Mariachi stage > Hat maker => chava: People opened their windows. All of them, all the way across town. A man shouted, play it again! So we did.

= puertovallarta | .39 | k3 | 0 | .1 | cove | tropic
tall|Look out for whales|marta: The whales come into this bay to have their babies. I swim with them, sort of. They swim, and I try not to be in the way. Build me somewhere to spot them from.
order|Early warning|marta: I want a newsroom somewhere above a whale tank. The second they see a whale, they can tell the whole town. The rest of the news can wait.|Newsroom > Whale tank
calm|A brand-new whale|marta: There's a baby out there that was born last night. It's only about as big as your truck. Its mom's watching you. I'd be very, very careful.
fixed|Off the cruise ship|paco: They're redoing the cruise ship, and they just left all this on the dock. I asked if I could have it, and the guy was like, yeah. So now I have to, like, do something about it.|Whale tank,Juice stand,Arcade,Grandma's parlor,Tailor,Dance studio
race|The tour boats|marta: There are two tour boats, and only one of them's going to get the good spot. They've both started building. Captain Lalo's never lost at anything, and he's very boring about it.|marta:Captain Lalo
rescue|Wrong side of the bay|marta: All the rain comes down one side of that hill. They built on that side. There was another side. It was right there.|R Newsroom,Juice stand,Grandma's parlor
side|Mouth of the river|paco: So the river comes out here, and it just kind of takes the ground with it. It's super pretty. There were two trees there last week.
mark|The Whale Watch|marta: I want everybody to see one at least once. Whale tank for the ones we're looking after, and an aviary on the very top. If you watch the birds, they'll always show you where the whales are.|+Whale tank;Aviary ! => marta: There were eleven of them this morning. One jumped right out of the water, and nobody got a picture, because we were all just standing there.

= mazatlan | .4 | k3 | 0 | 0 | harbor | tropic
tall|The second-tallest lighthouse|beto: Our lighthouse is the second highest in the world, or it was. My wife says I tell everybody that. Well, now I've told you.
calm|The shrimp boats|beto: The boats go out at four, so all those men are sleeping. My brother's one of them. If you wake him up, he'll want to talk, and then none of us will get anything done.
order|Sunday best|beto: My wife and I have gone dancing every Sunday for fifty-one years. Dance studio, and a bakery right underneath it. She'll say she doesn't want anything, and then she'll eat mine.|Dance studio ^ Bakery
race|The young fellas|beto: There's a crew of young fellas with a brand-new crane. They called me grandpa. I am a grandpa. I'd still like to beat them.|beto:the young fellas
rescue|Carnival weekend|beto: They put it up during carnival. There was music, there was beer, and I think there was a clown in charge. I can't say I'm surprised.|L Bakery,Dance studio,Piñata workshop
fixed|Fifty-one years|beto: We're moving to a smaller place, and she says it can't all come with us. I said which part? She said, you choose. That's a trap. I've been married a long time.|Grandma's parlor,Hat maker,Dance studio,Bakery,Beehives,Bowling alley
side|The old pier|beto: The far end of the pier's been going down since I was a boy. I caught my first fish off it. I'd like there to be something on it again, even if it's only for a while.
mark|The Anniversary|beto: It's for her. Don't tell her. Grandma's parlor in it, just the way she likes, and a flower shop on the very top. I'll say I got lost and we ended up here.|+Grandma's parlor;Flower shop ! => beto: She knew. She's known for a month. She'd already bought a new dress. But she let me get us lost.

= lapaz | .41 | k2 | 0 | 0 | mesa | desert
tall|Desert and sea|ximena: I'm an engineer. I came out here because it's quiet and there's nobody to ask me if I'm really the engineer. Let's build something, and let's do the math first.
@ ximena Ximena|#d9a67c|#1f1a1f|#e0b43a|short
order|Sea lion problems|ximena: There are thirty sea lions on my dock, and they won't move. I've tried being reasonable. Cave pool for them, and a tailor somewhere above it, because one of them ate my sleeve.|Tailor > Cave pool
calm|Measuring|ximena: I've got an instrument down there that can feel a person walking a mile away. It's extremely expensive, and I've borrowed it. Let's both be very careful.
fixed|Leftover parts|ximena: I ordered everything twice, in case the first lot got lost. It didn't get lost. I've never been so annoyed by something going right.|Cave pool,Tailor,Hat maker,Newsroom,Taco stand,Meteorite museum,Cat hotel
rescue|Somebody else's math|ximena: They forgot to carry the one. I've got their notes, and I've found the exact spot. It's right there, where the coffee stain is.|R Tailor,Newsroom,Hat maker
race|The boss from the head office|ximena: My old boss has come to show me how it's done. He's got a hard hat with his name on it. It's never been worn, it's still got the sticker.|ximena:Ximena's old boss
side|On the sandbar|ximena: The tide covers this twice a day. I've worked out that it'll hold. I've worked it out four times, and I got the same answer three of them.
mark|The Lookout|marta: It's me again! I heard there were whale sharks here. Put a cave pool in, for practice, and a newsroom somewhere above it, and we'll tell everybody. // ximena: I'll check her numbers.|Newsroom > Cave pool => ximena: It's sunk exactly as far as I said it would, to the centimeter. I know nobody else is excited. I'm very excited.

= tijuana | .42 | k3 | 0 | 0 | arch | south
tall|As far as you can go|licha: I've come to help my niece with her first stall. It's the end of the country up here, you can see the other one from the roof. She's nervous. Build her something she can brag about.
order|Her first stall|licha: She wants a taco stand with an arcade right on top of it. I said, who goes to an arcade for tacos? There's already a line, so I've stopped talking.|Arcade ^ Taco stand
race|The salad man|tono: Did you know a famous salad was invented in this city? The man who makes it says it's better than my sauce. A salad! Hold my spoon.|tono:the salad man
calm|First day|licha: My niece is making her very first order down there. Her hands are shaking enough already. Let's not help.
fixed|Stuck at the border|licha: The truck's been waiting in line for two days, and the driver says he's going home. He's left the trailer. He's left his sandwiches, too, but I wouldn't.|Arcade,Taco stand,Studio flat,Roller coaster,Bakery,Aviary,Tailor
rescue|Built in one night|licha: They put up houses very fast here. My niece's landlord did this one between dinner and breakfast. He's very proud of it, so let me do the talking.|L Arcade,Taco stand,Studio flat
side|The hillside|licha: Everybody's built on that hill, and every time it rains, everybody moves down a bit. My niece says you get to know your neighbors that way.
mark|The Welcome Sign|licha: This is the first thing a lot of people see of this country, and I want it to be a good one. Piñata workshop for the color, and a taco stand on the very top, because nobody should arrive hungry.|+Piñata workshop;Taco stand ! => licha: My niece runs the one at the top. She told me I was holding up the line. I've never been so proud.

= chihuahua | .42 | k2 | 0 | 0 | mission | desert
tall|Dogs not included|rubio: Everybody asks me about the little dogs. I have one. His name's Hércules, and he's been sick in my hat. Please build something, I need to think about something else.
calm|He's finally asleep|rubio: Hércules has stopped barking. It's the first time since Tuesday. If you wake him up, I'll be very polite about it, but inside, I'll be screaming.
order|The canyon train|ximena: I'm mapping the railroad through the canyons. It has thirty-seven bridges, and I've stood on all of them. I want a clock works, and a print shop somewhere above it for the maps.|Print shop > Clock works
rescue|The mine shaft|rubio: There's a silver mine under the building. They knew. It was on the form. Next to it they'd written, it's probably okay.|R Print shop,Hat maker,Clock works
race|Hércules goes missing|rubio: The circus is building next door, and they say they've never seen a dog with such talent. They want to keep him. If I win, I get him back. I've thought about it, and I do want him back.|rubio:the circus
fixed|The circus left|rubio: They left in the middle of the night. They took the tent, and they left me this, and a note that says sorry about the dog.|Hat maker,Roller coaster,Popcorn factory,Cat hotel,Dance studio,Print shop
side|The edge of the canyon|ximena: It's deeper than the famous one. I've measured them both. The edge is a little loose, so I wouldn't stand there. I've also measured that.
mark|The Little Dog's Palace|rubio: He saved my life, you know. I fell asleep with the stove on, and he bit my ear. So I owe him something nice. Cat hotel, he likes the company, and a penthouse on the very top.|+Cat hotel;Penthouse ! => rubio: He's got his own elevator button, down at the bottom, where he can reach it. I don't worry about him at all. Well. A little.

= monterrey | .425 | k2 | 0 | 0 | saddle | desert
tall|The big one|ximena: This is where I grew up. See that mountain, the one that looks like a saddle? I've wanted to build something next to it since I was six. I've still got the drawing.
order|My mother's requests|ximena: My mother has opinions. She wants grandma's parlor, she wants it right on top of a greenhouse, and she wants to know if I'm eating properly.|Grandma's parlor ^ Greenhouse
calm|The steel works|beto: My nephew pours steel in there. When he's pouring, he can't so much as sneeze. So let's us not sneeze either.
fixed|Everybody sent something|licha: I told them all you were finishing up here, and everybody wanted to give you a little something for the last one. I'm sorry about the cave pool. That's from Itzel.|Cave pool,Mariachi stage,Hat maker,Taco stand,Butterfly garden,Piñata workshop,Bakery
rescue|The drawing|ximena: I'd better tell you. This was mine. I was twenty-two, it was my first job, and I didn't do the math twice. That's why I do it four times now.|L Greenhouse,Grandma's parlor,Hat maker
race|Mercer's shortcut|mercer: The ground sinks, does it? Then I'll sell the basement. It's going to get bigger every year. // ximena: That's not how any of that works.|mercer
side|The dry river|ximena: It's only a river about once every ten years. I've checked the forecast. I've also brought boots.
mark|The Saddle Tower|ximena: This is the one from the drawing. I was six, so it's got a butterfly garden in it, and a mariachi stage on the very top. I've done the math. It works. I can't believe that it works. // dolores: Then let's go and build it.|+Butterfly garden;Mariachi stage ! => ximena: My mother's put the old drawing up in the lobby. I spelled tower wrong. I'm leaving it. // dolores: That's three countries done. I can hear drums from here, and the next one's all the way down in Rio.
`, br: `
= rio | .3 | d3 | 0 | 0 | cove | tropic
@ jussara Jussara|#7a4a30|#1f1a1f|#e0b43a|bun
@ zeca Seu Zeca|#a9683f|#e8e2da|#c8453a|cap
tall|Here come the drums|jussara: Carnival's in six weeks, and the drummers are practicing right next to your crane. They won't stop, so you'll have to listen. It goes quick, quick, slow. // dolores: Drop it on the slow one.
order|Costumes first|jussara: I've got three hundred costumes, and nobody can dance until they fit. Samba studio, and a tailor somewhere under it. They can get sewn in on the way up.|Samba studio > Tailor
calm|Sunday on the beach|zeca: It's Sunday, and everybody I know is asleep on the sand. I've sold coconuts here for fifty years, and I've never woken up a customer. Let's keep it that way.
race|The other samba school|jussara: The school on the next hill won last year. Their float had a waterfall on it. I'm not upset about it. I've just been thinking about it every day since.|jussara:the other samba school
fixed|After the parade|jussara: This is what comes off a float when you take it apart. I don't remember putting a dentist on there, but it was a very long night.|Coconut stand,Samba studio,Tailor,Dentist,Popcorn factory,Flower shop
rescue|Halfway up the hill|zeca: Everybody on this hill builds their own house, one floor at a time, when they've got the money. This man got some money, and then he got a dog. The dog comes first.|R Coconut stand,Tailor,Family flat
side|Right behind the drummers|zeca: There's a lot behind the practice hall. The drums never stop, not for lunch, not for anything. I lived there for a year. I still walk in time.
mark|The Parade Tower|jussara: The parade's one night a year, and then it's gone. I want somewhere it's always carnival. Samba studio inside, and a toucan house on the very top, because nobody dresses better than a toucan.|+Samba studio;Toucan house ! => jussara: We won! By half a point! I've been screaming since Tuesday, so I'm writing this down for you.

= saopaulo | .31 | d3 | 0 | 0 | rows | green
@ tanaka Dr. Tanaka|#ecc49c|#4a4448|#3f8a8a|short
@ luana Luana|#6a3f2a|#1a1a1f|#6b4a9a|long
tall|Twelve million neighbors|tanaka: I'm a doctor here. There are twelve million of us, and it feels as though they're all in my waiting room. I'd be very glad of some more space, and up is the only way left.
order|Night shift|tanaka: I need coffee, and I need it close. Please put a coffee roaster right on top of a noodle bar. My grandfather would have liked that. He came here to pick one, and he missed the other.|Coffee roaster ^ Noodle bar
race|Rush hour|luana: So I DJ, and my crew's putting up a club. There's this other crew doing the same thing, and it took them four hours to get here in the traffic. That's our lead. Let's use it.|luana:the other crew
calm|Operating theater|tanaka: My colleague's operating on the third floor of that building. He has very steady hands. I'd like you to have them, too, for about the next half hour.
fixed|The night market|luana: My uncle runs a night market, and he's moving it across town. He can't stop the trucks here, so you've got to grab it as it goes by. I'm serious. They're not stopping.|Noodle bar,Kite shop,Tailor,Arcade,Coffee roaster,Newsroom
rescue|Too much bass|luana: Okay, that was us. We had a party on one side of the building, and it was a really good party, and now the building's like that.|L Noodle bar,Dance studio,Kite shop
side|Under the overpass|luana: There's a spot under the big overpass where the drum groups go, because of the echo. It's every night, and it's the whole night. I love it. You might not.
mark|The Night Light|luana: I want one place that never closes. Coffee roaster, obviously, and a dance studio somewhere above it. People come down for a coffee, and then they go straight back up.|Dance studio > Coffee roaster => tanaka: I went in for a coffee after work. I'm told I danced. There's a video, and all of my patients have seen it.

= curitiba | .31 | d4 | 0 | 0 | glass | green
@ neide Dona Neide|#f2cdb0|#b99ad0|#6a9a5f|curly
tall|I see everything|neide: I've lived across the street since 1961, and I see everything. I saw you park. I'd like something nice to look at out of this window, please, and I'd like it tall.
calm|The bingo|neide: We've got bingo at three, and Dulce's only got one number left. If you drop something and her card goes on the floor, I'll never hear the end of it. Neither will you.
fixed|Mrs. Pacheco is moving|neide: She says she isn't taking any of it with her. I said, not even the cat hotel? And she looked at me. So I think something happened with the cats.|Cat hotel,Grandma's parlor,Kite shop,Flower shop,Coffee roaster,Bakery
order|A room with a view|neide: I'd like grandma's parlor somewhere above a newsroom. If there's any news, I want to hear it through the floor before it's printed.|Grandma's parlor > Newsroom
race|The bus drivers|tanaka: The buses here are the best in the world, and the drivers know it. They've decided that they can build as well. They've already got a timetable for it.|tanaka:the bus drivers
rescue|I told him so|neide: I watched that man build it, and I knocked on the window every time he went wrong. He waved back. He thought I was being friendly.|R Newsroom,Cat hotel,Kite shop
side|Behind the band school|neide: There's a school for drummers over there. I wrote them a letter about the noise. They wrote back to say thank you, and would I like to join? I did think about it.
mark|The Best Window|neide: I want the best window in the whole city. Put a greenhouse in there for my orchids, and grandma's parlor on the very top, with the chair facing out.|+Greenhouse;Grandma's parlor ! => neide: I can see all the way to the airport. A man at number forty-two has a lady friend, and nobody knows it but me. And now you.

= florianopolis | .32 | d3 4,.9 | 0 | 0 | cove | tropic
@ caio Caio|#d9a06c|#d9b45a|#e8795f|long
tall|Forty-two beaches|caio: This island's got forty-two beaches, and I've surfed all of them. Today's kind of windy, so the waves are a mess. That's the only reason I'm here, to be honest.
order|Breakfast after|caio: Okay, so you surf, and then you're starving. Coconut stand, with a kite shop right on top of it. Then if there's wind, you grab a kite, and if there isn't, you have another coconut.|Kite shop ^ Coconut stand
calm|Turtle night|caio: The baby turtles are hatching on the beach tonight, and they go toward the light. So we've turned everything off. If you could build in the dark, and really quietly, that'd be amazing.
race|The guys from the north beach|caio: They say their waves are better, and they're wrong. Now they say they can build faster, and I don't know, man. They might be right about that one.|caio:the north beach guys
rescue|Somebody else's surf shack|caio: My friend built that in an afternoon. He says he was going with the flow. You can see which way it was flowing.|L Coconut stand,Kite shop,Juice stand
fixed|Washed out of a van|caio: There was a van on the beach, and then the tide came in, and now there's some stuff on the beach. Nobody wants to say whose van it was. It was mine.|Kite shop,Whale tank,Coconut stand,Dance studio,Cinema,Taco stand
side|The windy point|caio: Right at the end of the island there's wind, and there's drums, because that's where they have the bonfire. It's the best place in the world. You can't hold on to your hat, though.
mark|The Wave Watch|caio: I want to be able to see all forty-two at once. Whale tank in it, they come by in the winter, and a kite shop on the very top. If the kites are going crazy, stay in bed.|+Whale tank;Kite shop ! => caio: I can see forty-one. There's one behind the hill. I think that's going to be my secret one.

= portoalegre | .32 | d4 | 0 | 0 | bridges | green
@ bento Bento|#c98f66|#1a1a1f|#5f86b5|cap
tall|My first city|bento: I'm a cowboy, ma'am, sir. I've got two hundred cows, and I've never been above the second floor of anything. My daughter lives here now. I'd like to see her from up high, if that's all right.
order|Something I know|bento: I don't know about restaurants. I'd like a bakery, and a coffee roaster somewhere under it. If I can smell both of those in the morning, I'll feel at home.|Bakery > Coffee roaster
calm|Estrela's having her calf|bento: I had to bring one cow with me. She's due any minute. She's down there in the parking lot, and she's being so good about it. Just go gently, please.
fixed|The farm auction|bento: My neighbor's selling up, and nobody was bidding. I felt bad for him. I put my hand up, and then I couldn't get it to come down again.|Beehives,Coffee roaster,Bakery,Samba studio,Log cabin,Soccer field
race|The barbecue|bento: Two families are cooking for the whole street, and whoever's done building gets to light the first fire. I've never lost a barbecue. I don't like to talk about it.|bento:the Ferreira family
rescue|The old barn|bento: My father put that up with his brother, and they weren't speaking to each other at the time. He did that side, and my uncle did this side.|R Bakery,Beehives,Coffee roaster
side|By the river stage|bento: They have a dance down there every Saturday, and the drums go until sunrise. My daughter took me. I stood by the wall. I did tap my foot, though.
mark|The Cowboy's Window|bento: My daughter's having a baby, so I'll be coming a lot. Family flat in there for the three of them, and a log cabin on the very top, so there's somewhere I can take my boots off.|+Family flat;Log cabin ! => bento: It's a girl. She holds on to my mustache and she won't let go. I've been on the top floor for nine days, and I've forgotten to be scared.

= iguacu | .33 | d3 | 0 | .1 | falls | tropic
@ iara Iara|#a9683f|#2a1f1f|#b9a46a|long
@ otavio Otávio|#f0c6a2|#6b4a30|#f0dfb8|slick
tall|Two hundred and seventy-five waterfalls|iara: I map forests for a living, and I've counted all of these waterfalls. Twice, because the first time I got to two hundred and somebody asked me a question. Watch the ground, it's wet.
calm|The jaguar|iara: Don't look now. There's a jaguar lying on the path just behind the crane, and she's licking her foot. She doesn't mind us. I'd like to keep it like that.
order|Wings|iara: The toucans nest right next to the falls, so let's give them something better. Toucan house, and a flower shop right underneath it. They'll eat the flowers, but they'll be very happy.|Toucan house ^ Flower shop
race|Otávio has a better idea|otavio: Waterfalls are free. Did you know that? It's a terrible waste. I'm putting up a tower in front of them, with a ticket office. // iara: Please, please beat him.|iara:Otávio
fixed|Delivered to the wrong side|iara: There are three countries here, and the truck went to the wrong one. Then it went to the other wrong one. It's finally here, and the driver's gone to lie down.|Toucan house,Log cabin,Coconut stand,Noodle bar,Flower shop,Cinema
rescue|Water under it|iara: They built it next to a small waterfall. It isn't small anymore. I could have told them that, but they didn't ask me, they asked a man in a suit.|L Flower shop,Cinema,Toucan house
side|The rock in the middle|iara: There's a rock right in the middle of the river with water going past on both sides. It sounds like a hundred drums. Then a real drum group turned up as well, for the echo.
mark|The Open Window|iara: I want people to come and look at the forest without standing on it. Toucan house in there, and a greenhouse somewhere above, and we'll leave the windows open for whoever wants to come in.|Greenhouse > Toucan house => iara: A hundred and six kinds of bird so far, and something that took my sandwich. I've put it on the list as unknown.

= campogrande | .33 | d3 5,1.3 | 0 | 0 | prairie | green
tall|Cattle country|bento: This is more like it. You can see a cow from here. They tell me the macaws fly right down the main street, big as dogs, and nobody looks up. I looked up. I walked into a bench.
order|The macaws' breakfast|iara: The blue ones only eat one kind of nut, and it's as hard as a rock. Coconut stand for practice, and a toucan house somewhere above it. I know they aren't toucans. Don't tell them.|Toucan house > Coconut stand
fixed|The cattle truck|bento: The cows got off, and this was underneath them. I don't know how long it's been there. The cows didn't say anything.|Coconut stand,Tailor,Soccer field,Coffee roaster,Kite shop,Haunted hotel
calm|Two hundred cows|bento: They're all asleep standing up, and it only takes one. One of them gets a fright, and then you've got two hundred cows going down the main street. I've seen it. It was my fault.
rescue|The termites|iara: They didn't use the right wood. The termites here build towers as well, and I have to say, theirs are straighter.|R Tailor,Coconut stand,Haunted hotel
race|The rodeo clowns|bento: They build a stage for every show, and they fall off it on purpose. I never know if they're any good or not. They could be very good.|bento:the rodeo clowns
side|In the big swamp|iara: It floods for half the year, and it's full of alligators, and every frog in there sings in time. It's louder than any carnival. I go there on vacation.
mark|The Macaw Hotel|iara: They've lost a lot of their trees, so they need somewhere tall to sleep. Toucan house in the middle, and the beehives on the very top for the flowers. Macaws and bees get on fine.|+Toucan house;Beehives ! => iara: Two hundred and nine last night. They talk until about ten o'clock, and then one of them says something, and they all go quiet.

= cuiaba | .34 | d3 | 0 | 0 | mesa | desert
tall|The hottest city in the country|neide: I've come to visit my sister, and it's forty-one degrees. She hasn't stopped talking about her fan. Build something tall, would you, so there's some shade to stand in?
order|Cooling down|neide: My sister wants a juice stand, and she wants it right on top of a hockey rink. I don't know where she heard of a hockey rink. I think she just liked the sound of ice.|Juice stand ^ Hockey rink
calm|Nap time|neide: Nobody does anything here between noon and three. They lie down, and they close the curtains. I've never seen my sister so quiet. Don't spoil it for me.
fixed|The church fair|neide: It's all donated, and it's for a good cause. They didn't say which cause. I asked, and Father Ivo changed the subject.|Juice stand,Dentist,Samba studio,Bakery,Kite shop,Grandma's parlor
race|My sister's builder|neide: She says her builder's better than mine. She's always been like this. She told everybody that her wedding cake was taller, and it was, but it was mostly cream.|neide:her sister's builder
rescue|It melted|neide: My sister says that the heat did it. I said it can't have been the heat. Then I put my hand on the wall, and, well, perhaps it was the heat.|L Juice stand,Bakery,Dentist
side|Up on the red cliffs|iara: It's cooler up there, and you can see the exact middle of South America. People come from everywhere to play drums on it. They say it's got energy. It's mostly got wind and goats.
mark|The Big Fan|neide: We want somewhere for the whole family to keep cool, and there are sixty-one of us. Cinema in there, they've got good air-conditioning, and a juice stand on the very top.|+Cinema;Juice stand ! => neide: We've watched eleven films this week. I don't know what any of them were about. It was nineteen degrees in there, and I've never been so happy.

= brasilia | .35 | d3 | 0 | 0 | glass | green
tall|Built from nothing|otavio: They put up this whole city in four years, in the middle of nowhere. Somebody made a fortune, and it wasn't me. I've come to put that right. What? I'm allowed to hire you. Just make it tall.
race|The minister's cousin|otavio: There's a contract, and it's between me and the minister's cousin. He's a nice fellow. He's got no talent at all. I hate how much we have in common.|otavio:the minister's cousin
order|Important people|otavio: The important people go upstairs, and they need to be seen going upstairs. A penthouse, somewhere above a newsroom. Then they'll be in the paper before they've even sat down.|Penthouse > Newsroom
calm|The speech|otavio: The president's giving a speech on the other side of that wall, and it's live on television. If there's a crash, they'll ask who did it. I'd have to point at you, you understand.
fixed|Office supplies|otavio: The government's getting rid of some office furniture. I said that I'd take it away for free. I didn't look in the boxes. I never look in the boxes.|Newsroom,Coffee roaster,Kite shop,Aviary,Penthouse,Studio flat
rescue|My last project|otavio: We don't need to talk about whose that was. It's got a curved wall, that's modern. It wasn't meant to be curved. Just fix it, and I'll tell everyone it was a tribute.|R Penthouse,Newsroom,Coffee roaster
side|The empty lawn|otavio: There's a big empty lawn in front of the parliament. Nobody's allowed to build there, and today there's a protest on it, with drums. I've got a permit. It's a very new permit.
mark|The Honest Tower|otavio: My mother's coming to visit. She thinks I build schools. So just this once, could you build me a school? Print shop for the books, and a wizard's study on the very top, for the teachers.|+Print shop;Wizard's study ! => otavio: She cried. She's told the whole family. Three hundred children start on Monday, and do you know, I might do another one. Don't tell anybody that.

= belohorizonte | .36 | d3 | 0 | 0 | rows | green
@ duda Duda|#b97a50|#4a2f24|#f0c83a|puffs
tall|One pitch, nine teams|duda: I'm the captain of my team, and we've got to share one field with eight other teams! Our practice is at five in the morning. If there's no room down here, let's go up!
order|Half-time|duda: We need a soccer field, and a juice stand somewhere above it, so people can watch us and have a juice. My brother says you can't put a soccer field in a building. My brother's on the bench.|Juice stand > Soccer field
race|The boys' team|duda: The boys' team says they need a clubhouse more than we do. We beat them four to one on Saturday. I scored three. So, you know, let's do that again.|duda:the boys' team
calm|Penalty kick|duda: It's the final, and Bia's taking the penalty! She's putting the ball down. Nobody move. Nobody even blink. You too!
rescue|My brother built it|duda: He said it'd be easy. He said I could help by standing over there. So I stood over there, and I watched, and it was really funny until it started to lean on our changing room.|L Juice stand,Kite shop,Samba studio
fixed|The lost property cupboard|duda: The sports center gave us everything in their cupboard, because they want us to stop asking for things. It's mostly left boots. And a roller coaster.|Roller coaster,Soccer field,Juice stand,Basketball court,Kite shop,Bakery
side|Next to the stadium|zeca: I came down for the big match. Sixty thousand people, and every one of them's got a drum. There's an empty lot next to the gate. You won't hear me shouting, but I'll be shouting.
mark|The Home Field|duda: Everybody gets a turn on this one. Little kids, and girls, and my brother if he asks nicely. Soccer field in it, and a penthouse on the very top where we keep the cup. We haven't got the cup yet.|+Soccer field;Penthouse ! => duda: WE GOT THE CUP! Bia scored, and then I scored, and then I fell over! It's up there right now! Go and look at it!

= salvador | .37 | d2 | 0 | 0 | fort | tropic
@ lia Mãe Lia|#5d3a28|#f0dfb8|#f0dfb8|bun
tall|The heart of the drum|lia: My child, this is where the drums come from. They play them in the street, sixty at once, and you feel it here, in your chest. Don't fight it. Breathe with it, and you'll be just fine.
order|Something in the pan|lia: I fry my bean cakes on the corner, and I've done it since I was a girl. I'd like a coconut stand, and a dance studio right on top. Their feet can keep time for my spoon.|Dance studio ^ Coconut stand
calm|The blessing|lia: They're washing the church steps today, with flowers and sweet water. It's been done every year for two hundred and fifty years. Come and watch, or work softly. Either's good.
fixed|From all my neighbors|lia: Everybody on my street gave something. They don't have much, so please don't leave any of it behind. That one's from Mr. Jorge. He's ninety-six, and he carried it here himself.|Coconut stand,Samba studio,Tailor,Family flat,Fancy restaurant,Flower shop
rescue|Old as the hills|lia: That house has held up six families and one very large piano. It's only tired. Anybody would lean a little. Help it up gently, now.|R Coconut stand,Tailor,Family flat
race|Two drum schools|jussara: I've come up here to learn from the best, and they've split into two groups, and now they won't talk to each other. Each one wants a hall. Whoever's first gets the good street.|jussara:the other drum school
side|Between two drum schools|lia: You'd have one on your left, and one on your right, and they don't agree on the time. I wouldn't want it. But somebody has to live in the middle, or how will they ever make peace?
mark|The Mother House|lia: I want a big house for anybody who needs a mother for the day. Fancy restaurant, and nobody pays, and a samba studio somewhere above it. You always feed them first, and then they can dance.|Samba studio > Fancy restaurant => lia: They all came. Both drum schools, and they sat at the same table. I put them there on purpose. Nobody argues with their mouth full.

= recife | .37 | d3 3,.9 | 0 | 0 | deco | tropic
tall|The city of bridges|luana: There's a river, and then there's another river, and it's all bridges. And the music's totally different here! It's so fast. People dance to it with tiny umbrellas. I've got to have one.
order|The umbrella shop|luana: So they dance with these tiny umbrellas, and a tailor makes them. Put a tailor in, and a samba studio right on top. Whoever drops an umbrella, it goes right back down to get fixed.|Samba studio ^ Tailor
calm|Sharks|caio: So there are actual sharks here. There's a sign and everything. My friend's out there getting his board back, and he's doing it super slowly. Let's all just be really chill for a minute.
race|Battle of the speakers|luana: This guy's sound truck is three stories tall, and he says it's the tallest in the north. It's basically a building already. I'm not letting a truck beat me.|luana:the sound truck
fixed|The giant rooster|luana: They build a rooster for carnival that's taller than a house, and this is everything that was holding it up. They've still got the rooster. They don't know where to put it, either.|Tailor,Samba studio,Cinema,Coconut stand,Aviary,Bowling alley
rescue|Built on a bridge|caio: I asked the guy why he built it on the bridge, and he said for the view. And then I looked, and okay, the view's really good.|L Tailor,Cinema,Coconut stand
side|The end of the breakwater|caio: It's just rocks, and then sea on both sides. The wind's nuts. And there's this old guy who sits out there and drums all day. I asked him why, and he said, why not?
mark|The Frevo Tower|luana: I want this to be where the two kinds of music meet. Samba studio in there, mine, and a jazz club on the very top, for theirs. I'm going to wire it all together, and I'm not going to ask anyone.|+Samba studio;Jazz club ! => luana: It worked! It was so loud that a boat sent us a message. I thought it was a complaint. They wanted to know the name of the song.

= natal | .38 | d3 | 0 | .12 | deco | tropic
tall|Santa's other house|zeca: This town's name means Christmas, and it's thirty degrees all year. I came here for a rest, and they've put me in charge of the nativity. It's all sand, so mind it doesn't lean.
calm|The biggest cashew tree|zeca: See that forest? That's one tree. One! It's been growing for a hundred and thirty years, and my grandson's somewhere inside it, looking for his shoe. Don't frighten him.
order|Christmas dinner|zeca: I'm cooking for forty people. I want a bakery, and a fancy restaurant somewhere under it. My wife says I can't cook. That's why I want it to be fancy, so they'll be looking at the curtains.|Bakery > Fancy restaurant
race|Santa number two|zeca: There's another Santa on this beach. He's got a better beard. He's building a grotto. I've been Santa here for five days, and I've never felt so strongly about anything.|zeca:the other Santa
fixed|The sleigh|zeca: He left it with the engine running and went for a swim. It's a dune buggy, it isn't really a sleigh, but this is what was in the sack.|Kite shop,Coconut stand,Grandma's parlor,Tailor,Bakery,Toucan house
rescue|The dune moved|caio: The sand dunes here are as big as hills, and they walk. That's what they told me. They just walk along, really slowly. And that one walked under a building.|R Bakery,Kite shop,Coconut stand
side|On the big dune|caio: People slide down it on, like, trays. It's so good. The top's totally soft, though, and there's a guy with a drum who goes boom when you hit the water. He does it every time.
mark|The Star on Top|zeca: They want a Christmas tree you can see from the sea. Well, I've seen your work. Kite shop in there for the decorations, and the northern lights on the very top. That's the star.|+Kite shop;Northern lights room ! => zeca: The fishing boats turned toward it. All of them, a whole line of little lights coming home. I had sand in my eyes. It was the sand.

= fortaleza | .39 | d3 2,.9 | 0 | 0 | deco | tropic
tall|Wind, wind and more wind|caio: This is the best place for kites in the world. It blows from July to January and it doesn't even stop for lunch. I've had sand in my ears for a week, and I've never been happier.
order|Kite repairs|caio: I've broken four kites since I got here. So, kite shop, and a coconut stand right underneath it. Then when I come in to get one fixed, I've got something to cry into.|Kite shop ^ Coconut stand
fixed|The raft fishermen|caio: These guys go out on, like, six logs and a sail. For days! And they brought all this back with them. I've got a wetsuit and a whistle, and I get scared at the buoy.|Whale tank,Coconut stand,Coffee roaster,Kite shop,Hat maker,Jazz club
race|The kite club|caio: There's a club here, and they've got matching kites. They said they'd race me, and I said at what, and they said anything. And then they pointed at your crane.|caio:the kite club
calm|The lacemaker|lia: My cousin makes lace, and she's got four hundred little threads on that pillow. One bump, and she'd have to start the whole thing again. She's been at it since June, my child.
rescue|Blown over|caio: It was straight when I went in the water. I was in there for twenty minutes. That's just what it's like here. My van's facing the other way, too.|L Kite shop,Hat maker,Jazz club
side|The kite beach|caio: So it's all wind, and there's always a drum circle at sunset, and I'd say there are about two hundred kites. You'll be fine. Just keep looking up. And also down.
mark|The Wind Tower|caio: I want to build something the wind's allowed to be in. Kite shop, and a jazz club somewhere above it. If we leave the windows open at the right places, I think it'll play a note.|Jazz club > Kite shop => caio: It plays a note! It's a really low one, and you feel it in your teeth. The fishermen use it to find the beach. I made something useful, man.

= saoluis | .4 | d2 | 0 | 0 | fort | tropic
tall|Everybody in blue tiles|tanaka: I've come for a medical conference, and I've skipped all of it. Every house here is covered in little blue tiles. I've walked around with my mouth open for two days. Let's add something worthy of it.
order|Doctor's orders|tanaka: I'd advise a dentist, and a popcorn factory right underneath. I know how that sounds. But I've been a doctor for thirty years, and people should be allowed to enjoy the problem first.|Dentist ^ Popcorn factory
calm|The patient|tanaka: There's a very old gentleman asleep in that window. He's a hundred and two. I asked him for his secret, and he said, nobody wakes me up.
fixed|The ox festival|jussara: They've got a festival where a dancing ox dies and comes back to life, and I've never cried so much at a costume. They're packing up now. They said take what you want, so I did.|Samba studio,Hat maker,Popcorn factory,Coffee roaster,Tailor,Dance studio
race|Two oxen|jussara: There are two teams, and each of them's got its own ox. Now each ox wants its own theater. I can't believe I'm saying this, but I'm with the black one with the sequins.|jussara:the other ox
rescue|Loose tiles|tanaka: I'd call it a slipped disc. You can see exactly where it's gone. We need to take the weight off it, and then put everything back over the middle. It's what I tell my patients.|R Popcorn factory,Dentist,Hat maker
side|Out on the white dunes|iara: It's a desert, and it's full of lakes. Blue ones, hundreds of them, and there are fish in them, and nobody's sure how they got there. The drums carry for miles. It's like they're right next to you.
mark|The Blue House|tanaka: I'd like to retire here one day, in a tall blue house. Hat maker in it, because I'll need one, and a clock works on the very top. I won't be looking at it. I just like to know it's there.|+Hat maker;Clock works ! => tanaka: I've told the hospital I'll be back next week. I said that last week, too.

= belem | .41 | d3 | 0 | .14 | harbor | tropic
@ raoni Raoni|#a9683f|#1a1a1f|#c96f4a|long
tall|Where the Amazon ends|raoni: This is where the Amazon meets the sea. My grandfather was a boat builder, I'm a boat builder, and I've never made anything that had to stand still. I'd like to try. The bank's soft, so take your time.
order|The morning market|raoni: The boats come in at four with the fruit, and it's gone by six. I want a juice stand, and a bakery somewhere above it. People will eat breakfast before the sun's up if you make it easy.|Bakery > Juice stand
fixed|A boat with too much on it|raoni: I told him it was too much for that boat. He said the boat would tell him if it was too much. Well, it told him.|Juice stand,Toucan house,Piñata workshop,Bakery,Kite shop,Soccer field,Coconut stand
calm|The rope|raoni: Two million people walk behind one rope here, and they all hold on to it. It's going past now. If you drop something, they'll all look up, and somebody will trip over somebody.
race|The steel boats|raoni: There's a yard across the water that only makes steel boats. They say wood's finished. My grandfather's first boat is still out there, working. So yes, I'd like to win this.|raoni:the steel boat yard
rescue|Two o'clock rain|raoni: It rains every day at two o'clock. You can set your watch by it. The man who built this didn't own a watch.|L Juice stand,Toucan house,Bakery
side|The tide flats|raoni: The river comes up four meters here and then it goes down again. Everybody's house is on legs. It's the only place I've ever seen a dog wait for the tide to go for a walk.
mark|The Boat Builder's House|raoni: I know how to make a thing that leans and comes back. That's all a boat does. Put a soccer field in there, for my boys, and a toucan house somewhere above it. I'll do the railings myself.|Toucan house > Soccer field => raoni: I made the railings out of an old mast. My youngest says the whole building smells like the river now. He meant it as a good thing.

= santarem | .42 | d2 | 0 | .12 | island | tropic
tall|Two rivers|iara: Look at that! One river's brown, and the other one's blue, and they run next to each other for miles and don't mix. I've been waiting my whole life to put that on a map. I need to get higher!
calm|The pink dolphin|iara: There's a pink dolphin right there. They're real! I've drawn them on maps, and I've never actually seen one, and I've got something in my eye, so please, don't make a splash.
order|Field notes|iara: I've got eleven years of notes, and they're getting damp. Print shop, and a greenhouse right on top of it. I want to look something up, and then go upstairs and check.|Greenhouse ^ Print shop
fixed|The river library|raoni: My sister runs a library on a boat. She's getting a bigger boat. The books are going across tonight, and you can have whatever's left, if you can keep up with her.|Print shop,Wizard's study,Coconut stand,Kite shop,Greenhouse,Coffee roaster,Cat hotel
race|Otávio's hotel|otavio: I'm in tourism now. A hotel, right here on the beach, before the river comes up. What do you mean, the beach goes under water? For how long? // iara: Six months.|iara:Otávio
rescue|Six months later|iara: That's the hotel he built last time. Nobody told him about the river. I did tell him about the river. I drew him a picture.|R Print shop,Coconut stand,Kite shop
side|The beach that disappears|raoni: It's the prettiest beach on the whole river, and it's only there half of the year. They have a big party to say goodbye to it. There are a lot of drums. It's a good party.
mark|The Map Room|iara: I'd like to make one map with everything on it. Every river, every tree that's got a name. Greenhouse in it, and a wizard's study on the very top. That's the closest thing you've got to a map room.|+Greenhouse;Wizard's study ! => iara: I've started on the wall. It's nine meters long already, and a little girl came in and showed me a creek I'd missed. So I've named it after her.

= manaus | .43 | d2 | 0 | .12 | plaza | tropic
tall|An opera house in the jungle|jussara: Somebody built an opera house out here, in the middle of the forest, a hundred and thirty years ago! They carried it up the river in pieces. So don't you tell me that anything's too much.
order|Ninety dancers|jussara: I'm putting on a show, and it needs a samba studio right on top of a hat maker. I've got ninety dancers, and every single one of them's wearing a fish.|Samba studio ^ Hat maker
calm|The high C|jussara: She's about to sing the highest note in the whole opera. She's closed her eyes. I'm holding hands with a man I've never met. Don't you dare drop anything.
fixed|The last boat up the river|raoni: I brought it all in one boat, and it took me nine days. The goat isn't for you. Everything else is.|Cave pool,Toucan house,Soccer field,Hat maker,Kite shop,Coffee roaster,Flower shop
rescue|The river took a bite|raoni: The river moves. It took a piece out of this bank in the night. It wasn't angry, it was only going past. Let's get her straight before it comes back for the rest.|L Hat maker,Coffee roaster,Flower shop
race|Mercer meets Otávio|mercer: I've gone into business with a local fellow, and he's exactly like me. It's been awful. He sold me my own hat. // otavio: It was a good price. Shall we race them, partner?|mercer
side|Where the rivers meet|raoni: Black water and white water, and a lot of soft mud in the middle. At night you can hear drums from the other bank. I've been over there to look. There's nobody there.
mark|The Jungle Carnival|jussara: This is the last one, so I want everybody in it. Samba studio, and a toucan house somewhere above it. The drummers are coming up from Rio, and Duda's bringing the whole team. // dolores: I'd better find something to wear.|Toucan house > Samba studio => jussara: You should have seen Dolores dance! // dolores: We don't need to talk about that. That's four countries finished. The next job's in Lima, and they've asked if we're good with heights.
`, pe: `
= lima | .32 | l5.0,0.25 | 0 | 0 | cove | desert
@ gaston Gastón|#c98f66|#a8a29c|#2f4a73|curly
@ wong Señor Wong|#ecc49c|#2a2426|#e0b43a|bald
tall|The edge of the city|gaston: The whole city stops at a cliff, and there's the ocean. My restaurant's right up against the rock. You can't swing a cat in there. // dolores: Or a floor. And the ledge slopes, so the building'll tip away from the rock. Land them near it, and mind you don't hit it.
order|Raw fish and hot rice|gaston: I do raw fish with lime, and my friend Wong does the best fried rice in the country. I want his noodle bar, with my fancy restaurant right on top of it. We've been arguing about it for nine years.|Fancy restaurant ^ Noodle bar
calm|The lime|gaston: You squeeze the lime, and then you've got exactly four minutes. Not five. If I jump, I'll lose count, and we'll have to throw it out and start crying.
race|Two Wongs|wong: My cousin opened a restaurant across the road, and he called it Wong's. Mine's called Wong's. Now he's building upstairs as well. I'm not angry. I'd only like to be taller.|wong:the other Wong
fixed|Kitchen clearance|wong: I'm clearing out the storeroom. My wife says some of it was there when we bought the place. I've been putting soup on top of a wizard's study for thirty years.|Noodle bar,Potato stall,Wizard's study,Bakery,Juice stand,Tailor
rescue|It followed the cliff|gaston: The man who built that looked up at the cliff, and he made it the same shape. I told him, the cliff's allowed to do that, it's a cliff.|L Noodle bar,Bakery,Tailor
side|Right under the rock|wong: There's a spot behind the market with the cliff so close that you can touch it from the window. It's cheap. I know why it's cheap.
mark|The Long Lunch|gaston: I want the kind of building where you come in for lunch and you leave after breakfast. Potato stall, we've got four thousand kinds, and a fancy restaurant somewhere above it.|Fancy restaurant > Potato stall => wong: He put my soup on his menu. He didn't ask me. He put my name next to it, in big letters, so I've let it go.

= ica | .33 | l-4.96,0.26 | 0 | 0 | mesa | desert
@ milagros Milagros|#d9a67c|#6b4a3a|#8fd0b4|long
tall|Sand on one side, rock on the other|milagros: I race buggies down the dunes, and I surf in the winter. My mom says I'm allergic to sitting down. Build me something high, and I'll work out how to get down from it.
order|The little lake|milagros: There's a lake in the middle of the desert here, with palm trees and everything. I want a cave pool, and a juice stand somewhere above it. After four hours of sand, you'd cry if you saw a juice.|Juice stand > Cave pool
calm|The grape harvest|gaston: I've come for the grapes. They're in those baskets, and they've got to stay whole until they're pressed. If one goes, they all start going. It's just like my kitchen staff.
race|The buggy boys|milagros: They've got four buggies and no brakes. I beat them down the dune yesterday, and now they want to go the other way. Up. So let's go up.|milagros:the buggy boys
rescue|The dune got in|milagros: They left a window open. That's all it was. One window, for one night. Now half the building's full of sand, and it's the wrong half.|R Juice stand,Flute shop,Cinema
fixed|In the back of the buggy|milagros: I've been driving around with this lot since March. I thought that noise was the engine.|Flute shop,Cave pool,Taco stand,Kite shop,Juice stand,Dance studio
side|Behind the big dune|milagros: There's a rock sticking out behind the tallest dune, and the wind's scooped out a hole next to it. It fits one building. Just one, and only if it breathes in.
mark|The Oasis|milagros: I want it to look like the lake does when you come over the top of the dune, and you can't believe it's real. Cave pool in it, and the greenhouse on the very top.|+Cave pool;Greenhouse ! => milagros: A man crawled over the dune this morning, and he looked at it, and he said, oh, come on. He thought he was seeing things. I gave him a juice.

= nazca | .34 | l4.91,0.27 | 0 | 0 | mesa | desert
@ salas Doctora Salas|#c98f66|#2a2426|#5f86b5|cap
tall|You have to see it from above|salas: There's a hummingbird down there as long as a football field. Somebody drew it in the ground two thousand years ago, and you can't see it from the ground! Please, get me up high.
calm|Don't step on the monkey|salas: You're about four meters away from its tail. It's lasted two thousand years with nobody stepping on it. I'd love for it not to be us.
order|Who were they drawing for?|salas: I think it was for the stars. My professor thinks it was for rain. I'd like a star observatory, somewhere above a print shop, so I can prove it and then post him the proof.|Star observatory > Print shop
fixed|The dig's finished|salas: We ran out of money, so the dig's over. I've labeled everything. That one's labeled "no idea." So's that one.|Print shop,Weaving studio,Meteorite museum,Potato stall,Flute shop,Haunted hotel
race|The alien man|salas: There's a man with a television show who says that aliens drew the lines. He's putting up a landing tower. I've been very professional about it until now.|salas:the alien man
rescue|They dug under it|salas: That was my students. They were looking for a pot. They found the pot, and it's a beautiful pot, but it was holding up the corner.|L Print shop,Weaving studio,Potato stall
side|Next to the old tombs|salas: You can have the strip between the rock and the rope. If you hear a noise, it's the wind. I've been telling my students that for years, and I've nearly started to believe it.
mark|The Hummingbird Tower|salas: I want children to come up here and see it all at once, the bird and the monkey and the spider. Weaving studio in it, they used the same patterns, and a star observatory on the very top.|+Weaving studio;Star observatory ! => salas: A little boy looked down for a long time, and he said, they must've been really bored. I'm putting that in my paper.

= arequipa | .35 | l-4.87,0.27 4,1 | 0 | 0 | volcano | desert
@ quispe Señora Quispe|#a9683f|#1f1a1f|#e0559a|cap
tall|The white city|quispe: This whole city's built out of a volcano. It came out hot, it went hard, and we cut it into blocks and put windows in it. You don't waste a thing like that. So how high will you go?
order|Warm wool|quispe: I've got ninety alpacas, and I sell everything they don't need. Alpaca barn, and a weaving studio right on top. The wool goes up the stairs, and the sweaters come down.|Weaving studio ^ Alpaca barn
calm|The guinea pig race|quispe: My grandson's guinea pig is in a race today. There are six little houses, and they run into one. Everybody's got money on it. If you bang, they'll all go home.
race|The other sweater lady|quispe: There's a woman on the corner who says hers are baby alpaca. I know that alpaca. He's eleven. He's got a beard.|quispe:the other sweater lady
fixed|My sister's shop|quispe: My sister's giving up the shop, and she says I can have what's in it if I stop telling her how to run it. I've agreed. She's left the lights on, by the way.|Weaving studio,Hat maker,Flute shop,Bakery,Tailor,Family flat
rescue|The volcano coughed|quispe: It's only a little cough. It does that. But that house was built by my nephew, and he's the kind of man who falls over when somebody sneezes.|R Weaving studio,Flute shop,Bakery
side|The condors' ledge|salas: It's one of the deepest canyons in the world. You get the rock on one side, and on the other side you get a very long time to think. The condors will come and look at you.
mark|The White House on the Hill|quispe: I've been selling on the street since I was seven, rain and sun. I'd like one good warm building with my name on it. Alpaca barn, and grandma's parlor on the very top. I'm the grandma.|+Alpaca barn;Grandma's parlor ! => quispe: I sat in it on the first night, and I didn't sell anybody anything. Then a tourist knocked, and I sold him two hats.

= tacna | .35 | l4.82,0.28 | 0 | 0 | mission | desert
@ ines Inés|#d9a67c|#9a4a2f|#d0a03a|long
tall|Right before the border|ines: I'm a journalist. I write about buildings that fall down. So I'll just be over here, with my notebook. Don't mind me. You carry on.
order|The morning edition|ines: I want a newsroom, and I want a coffee roaster somewhere under it. I've got a deadline at six, and nobody's ever met a deadline on tea.|Newsroom > Coffee roaster
calm|The recording|ines: I'm interviewing the mayor in there, and he's about to admit something. I can feel it. He's gone red. Don't make a sound.
fixed|Evidence|ines: It was all in a warehouse the police had for eight years. The case is closed. I can't tell you what it was about, but I'd wipe down that bowling alley.|Bowling alley,Newsroom,Hat maker,Juice stand,Flute shop,Studio flat
rescue|My last story|ines: I wrote four pages about that one. The builder rang me up and shouted at me, and while he was shouting, a bit more of it came off. You can hear it on the tape.|L Newsroom,Hat maker,Juice stand
race|The rival paper|ines: The other paper's moving to a bigger office. Their last headline had two mistakes in it. One of them was the word "headline."|ines:the rival paper
side|Under the cliff road|ines: I've written about this lot three times. The cliff's too close, the road's above it, and nobody's ever finished anything here. I've already got the article half done. Prove me wrong.
mark|The Good News|ines: I've never once written a nice story. My editor says I don't know how. Newsroom in it, so I can work, and a flower shop on the very top. Go on, give me something to be nice about.|+Newsroom;Flower shop ! => ines: I wrote it. It took me all night. The headline's "It Stood Up." My editor's had it framed.

= puno | .36 | l4.78,0.29 | 0 | .1 | lake | snow
@ hilario Don Hilario|#7a4a30|#c9c2b8|#3a2a2a|cap
@ kusi Kusi|#b97a50|#1a1a1f|#3a6ab0|short
tall|The highest lake|hilario: My grandfather lived on an island made of reeds. I live on an island made of reeds. You put down new ones on the top, and the old ones rot away underneath. So the ground's soft. Everything is, up here.
order|Potatoes for the winter|hilario: We freeze the potatoes at night, and we step on them in the morning. They'll keep for ten years. I want a potato stall, and a family flat somewhere above it.|Family flat > Potato stall
calm|Grandpa's asleep|kusi: Shh! Grandpa's having his nap. He says he isn't, he says he's resting his eyes, but he's snoring. If you wake him up, he'll tell us the one about the fox again.
race|My cousins' island|kusi: My cousins have got their own island, and it's got a slide! They say we can't have a tower, because we'll sink. We won't sink! Will we?|kusi:Kusi's cousins
rescue|The island turned around|hilario: Somebody forgot to tie it down, and in the night the whole island turned around. The sun used to come in the kitchen. Now it comes in the other side, and so does the lake.|R Potato stall,Flute shop,Family flat
fixed|Grandpa's boats|kusi: Grandpa made all these boats out of reeds, and this was inside them. I got to unpack it! I found a star observatory! Well, I found the box.|Potato stall,Flute shop,Star observatory,Weaving studio,Juice stand,Log cabin
side|The rocky shore|hilario: There's rock on the one side, and there's water on the other, and in the middle there's about as much room as a donkey needs. I've measured it. With the donkey.
mark|The Island in the Sky|kusi: I want it to be so tall that Grandpa can see his old house on the other side! Flute shop in it, because he plays, and the cloud terrace on the very top. He says he's touched a cloud, but I don't believe him.|+Flute shop;Cloud terrace ! => hilario: I saw the house. The door's still blue. Then a cloud came in and sat down right next to us, and Kusi didn't say a word. That's never happened.

= cusco | .37 | l-4.73,0.3 | 0 | 0 | plaza | south
@ wayra Wayra|#a9683f|#1f1a1f|#5f8a4a|cap
@ chasqui Chasqui|#a9683f|#1a1a1f|#e8793a|short
tall|The middle of the world|chasqui: Sorry! Sorry, one second. I just ran here. I'm a mountain runner, like in the old days, they ran messages over the whole empire. I've got one for you. It says, build it tall. That's it!
order|Somewhere for the alpacas|wayra: I look after my family's alpacas. The smallest one's called Button. They need a barn, and a cloud terrace right on top of it, because that's where the good grass is.|Cloud terrace ^ Alpaca barn
calm|Twelve corners|salas: There's a stone in that wall with twelve corners, and it fits so well that you can't get a piece of paper in. They had no mortar. They had no wheels! Please don't be the one who knocks it loose.
race|The message|chasqui: There's a guy on a motorbike who says he's faster than me. He is, on a road. This isn't a road. Let's see him carry a dance studio up it.|chasqui:the motorbike guy
fixed|Off the train|wayra: The train stopped, and they put all this out on the grass, and then the train went away. I think it's for us. Button's eaten the label.|Alpaca barn,Flute shop,Potato stall,Cinema,Dance studio,Weaving studio
rescue|Button did it|wayra: She didn't mean to. She leans on things when she's tired. And then the others all came and leaned on it too, because she was.|L Flute shop,Potato stall,Cinema
side|On the old terraces|salas: They cut these steps into the mountain five hundred years ago, to grow corn on. Each one's about as wide as a bus. There's a wall behind you, and in front of you there's the next step down.
mark|The City in the Clouds|salas: There's an old city up there on the ridge, and nobody from outside knew about it for four hundred years. I'd like to leave something next to it that deserves the view. Alpaca barn, they were here first, and a star observatory on the very top.|+Alpaca barn;Star observatory ! => wayra: Button went all the way up by herself. She looked at the old city, and she looked at me, and then she ate my hat. I think that means she likes it.

= ayacucho | .38 | l4.68,0.31 | 0 | 0 | mission | desert
@ tiarosa Tía Rosa|#5d3a28|#ece6de|#3fb0b0|curly
tall|Thirty-three churches|tiarosa: There's a church here for every year of your life, as long as you die at thirty-three! Ha! I'm seventy-four, so I've started going around again. Come on, build me something with a bit of fun in it.
order|Sunday lunch|tiarosa: I cook on Sundays, and anybody can come. I've never counted them. I want a family flat right on top of a bakery. Then nobody can say they couldn't find it, because of the smell!|Family flat ^ Bakery
calm|The carpet of flowers|tiarosa: They've made a carpet out of flower petals, right down the middle of the street. It took them all night. Ha! Don't make me laugh, I'll blow it away.
race|My ex-husband|tiarosa: He's a builder. He's a good builder, too, I'll give him that. He was a terrible dancer. Let's beat him, and then I'll ask him how his knees are.|tiarosa:Tía Rosa's ex-husband
rescue|My ex-husband's second house|tiarosa: I know I said he was good. That's from the year I left him. He wasn't concentrating. Ha! Look at it. That's a broken heart, that is.|R Bakery,Flute shop,Student digs
fixed|Left over from the wedding|tiarosa: It was my niece's wedding, and there were nine hundred people. The cake was so big that two of the cousins moved into it. You'd better take the rest before they come back.|Bakery,Dance studio,Flute shop,Flower shop,Cloud terrace,Hat maker
side|Behind the bell tower|tiarosa: There's just enough room for a building between the hill and the bells. They ring on the hour. You'll find out how loud, on the hour. Ha!
mark|The Sunday House|tiarosa: I want a big loud house full of people. Bakery in there, and a dance studio on the very top, so they can bang on the floor and I'll know they're happy.|+Bakery;Dance studio ! => tiarosa: He came! My ex-husband! He ate three plates, and then he danced, and he's still terrible. I laughed so hard that I had to go and sit on the stairs.

= huancayo | .39 | l-4.64,0.31 | 0 | 0 | peaks | snow
tall|The train above the clouds|chasqui: I raced the train up here. It's one of the highest railroads in the world, and they give you oxygen on it! Nobody gave me any oxygen. Can I just sit on this for a second? Go ahead, start.
order|The Sunday market|quispe: People walk down from eleven villages to sell here. I want a weaving studio, and a potato stall somewhere under it. You buy a potato to keep your hands warm, and then you go up and buy the gloves.|Weaving studio > Potato stall
calm|Thin air|chasqui: There's not much air up here. So everybody just has to breathe really slowly, and not do anything exciting. That's hard for me. I'm going to go and stand over there.
fixed|Freight car nine|quispe: They uncoupled it because it was too heavy for the hill. So it's been sitting there, and the snow's been coming in. I only wanted the wool. But I'm not a person who can leave things in the snow.|Weaving studio,Hockey rink,Potato stall,Cat hotel,Flute shop,Alpaca barn
race|The train crew|chasqui: The train crew says they can get a tower up before I can run to the top of that hill and back. I said that isn't the same race. They've already started. Do you mind?|chasqui:the train crew
rescue|Built at a run|chasqui: That was mine. I did it in one day. I was so fast! I've been told that the cement's supposed to dry between floors. Nobody tells you that when you're running.|L Weaving studio,Potato stall,Cat hotel
side|Between the tunnel and the drop|quispe: The train comes out of the mountain, and it goes straight onto a bridge, and there's a little shelf in between. My cousin had a stall there. She sold very fast. She had to.
mark|The Station in the Sky|chasqui: I want somewhere to run to. Everybody needs somewhere to run to. Potato stall, because I'll be starving, and a cloud terrace on the very top, and I'm going to lie down on it.|+Potato stall;Cloud terrace ! => chasqui: I lay down. I was there for a whole hour, and I just looked at things. I think I've been going past a lot of stuff.

= trujillo | .4 | l4.59,0.32 | 0 | .1 | pyramid | desert
tall|A city made of mud|salas: A thousand years ago there was a city here with fifty thousand people in it, and every wall was made of mud. It's still standing. So don't let anybody tell you that mud's no good. It's a little soft, though.
order|Surfing's oldest beach|milagros: They were surfing here three thousand years ago. On reeds! Dr. Salas showed me a pot with a guy doing it. I want a cave pool, with a flute shop right on top of it, because that guy looked like he'd have a flute.|Flute shop ^ Cave pool
calm|The painted wall|salas: We've just uncovered it. It's a wall with a face on it, still red, still yellow. Nobody's seen it in fifteen hundred years. He's looking at you. Say hello quietly.
race|The bulldozers|salas: There's a company that wants to put a parking lot on top of all this. The judge says whoever's got a building standing first can keep the land. I've never run so fast in my life, and I wasn't wearing shoes.|salas:the parking lot company
fixed|The museum's basement|salas: The museum's moving, and the basement's full. I've found four things down here that we've been looking for since 1987, and one thing that we reported stolen.|Meteorite museum,Cave pool,Weaving studio,Newsroom,Flute shop,Dentist
rescue|It rained once|salas: It only rains here about once every ten years. They'd built it in year nine.|R Flute shop,Newsroom,Weaving studio
side|The back of the old pyramid|milagros: There's a pyramid, and it's so old that it just looks like a hill. Dr. Salas says we can go next to it, and not on it, and not in it. She said it to me twice. She was looking right at me.
mark|The House of the Painted Face|salas: I'd like him to have a proper home, with a roof, where people can come and look back at him. Meteorite museum's the closest thing you've got, and a weaving studio somewhere above it.|Weaving studio > Meteorite museum => salas: A woman stood in front of him for an hour. She said that he looks like her uncle. I've checked. He does.

= cajamarca | .41 | l-4.55,0.33 | 0 | 0 | aqueduct | south
tall|Land of cheese and hats|hilario: I've walked over to see my brother. It took four days. They make cheese here, and they make very tall hats, and I think it's so they can carry more cheese. Build it high. I'll look for it on the way home.
order|A proper hat|hilario: My hat's forty years old. My brother says I should get a new one. I want a hat maker, and an alpaca barn somewhere under it. I don't want a new one. I want them to fix this one.|Hat maker > Alpaca barn
calm|The milking|hilario: My brother calls each cow by her name, and she comes when she hears it. It's Margarita's turn now. She's shy. If you make a noise, she'll go home, and so will the cheese.
fixed|Carnival buckets|kusi: At carnival here they throw water and paint at everybody! It was the best day of my whole life! This is all the stuff they threw it at. Some of it's still a bit orange.|Hat maker,Piñata workshop,Potato stall,Bakery,Alpaca barn,Juice stand
race|The brothers|hilario: My brother says he's the older one. I say that I am. There's nobody left to ask. So we've decided that whoever's tower goes up first is the older brother.|hilario:Don Hilario's brother
rescue|My brother's cheese house|hilario: He keeps all the cheese on one side, because it's cooler. I've told him. I told him in 1974, and I told him again on Tuesday.|L Hat maker,Bakery,Juice stand
side|The ledge with the windows|salas: There are hundreds of little windows cut into that cliff. They're tombs, and they're nearly two thousand years old. You'll have neighbors on one side, and they're very quiet.
mark|The Brothers' House|hilario: We're too old to walk four days. So we'd like one house for the both of us. Alpaca barn, and grandma's parlor on the very top. It was her chair we always fought over.|+Alpaca barn;Grandma's parlor ! => hilario: He sits in it in the morning, and I sit in it in the afternoon. We found her recipe under the cushion. She'd written our birthdays on the back. He's older.

= piura | .4 | l4.5,0.34 3,.9 | 0 | 0 | deco | desert
tall|Summer all year|milagros: I followed the waves all the way up here. There's a wave that goes left, and it goes on for so long that you forget what you were doing. What were we doing? Oh, yeah. Tall!
order|After the surf|gaston: I drove for fourteen hours to taste one fish stew. It was worth it. I want a fancy restaurant right on top of a juice stand. By the time people have climbed up, they'll be ready to understand it.|Fancy restaurant ^ Juice stand
calm|The pelican|milagros: There's a pelican on your hook. He's got a fish, and he's trying to work out how to swallow it. He looks so worried. Let's give him a minute.
race|The seaside hotel|gaston: They're building a hotel next to my stew. It'll be forty rooms, and the lady who makes the stew will have to move. She's eighty-one! She made me a second bowl! We're going to win this.|gaston:the seaside hotel
rescue|The wrong wave|milagros: There was this really big wave. I was on it, and I was having such a good time, and then I saw where it was going. I shouted. I don't think the building heard me.|R Juice stand,Kite shop,Flute shop
fixed|The fishing co-op|gaston: The fishermen paid her in whatever they had, for sixty years. She's never thrown any of it away. She says somebody might come back for it.|Whale tank,Kite shop,Potato stall,Juice stand,Flute shop,Bakery
side|The pelicans' cliff|milagros: It's the cliff where all the pelicans sleep. So there's rock on that side, and wind on the other, and, um, you're going to want a hat. Not for the sun.
mark|The Stew Pot|gaston: It's for her. Señora Elvira, eighty-one, the best cook I've ever met, and she's never had a real kitchen. Fancy restaurant in it, and a penthouse on the very top, so she can put her feet up.|+Fancy restaurant;Penthouse ! => gaston: I asked her for the recipe. She laughed at me for quite a long time. Then she gave me an apron, and she told me to start with the onions.

= tarapoto | .4 | l-4.46,0.35 d3 | 0 | 0 | volcano | tropic
@ rojas Capitán Rojas|#a9683f|#1a1a1f|#2f4a73|cap
tall|Where the mountains end|rojas: Captain Rojas, at your service! I run a riverboat, and the river's two days that way. I had to park it. Ha! You've got a mountain on your left and a jungle on your right, and somebody's always drumming in it.
calm|The smallest monkey|rojas: There's a monkey on my shoulder the size of my thumb. I don't know how long he's been there. He's fallen asleep, and I've got a cramp, and I'm not going to move until he does.
order|Chocolate|rojas: The best chocolate in the world grows right here, and my passengers eat all of it. I want a bakery to cook it in, and a toucan house somewhere above it. They're terrible thieves, but they're good company.|Toucan house > Bakery
fixed|Cargo for upstream|rojas: I've got a boat that holds forty tons, and I've got forty-six tons. I've thought about it from every side. I think you'd better take some.|Toucan house,Coffee roaster,Bakery,Potato stall,Kite shop,Soccer field
race|The zip line crew|milagros: There's a crew here putting up a zip line, and they said that I could go first if I beat them to the top. I want to go first! I always want to go first!|milagros:the zip line crew
rescue|Under the waterfall|rojas: They built it next to a waterfall, for the sound. I'm a captain. I could've told them that the sound comes with water.|L Bakery,Kite shop,Coffee roaster
side|The ledge by the falls|rojas: You've got wet rock on the one hand, and on the other you've got nothing whatsoever. And the frogs keep time, all night long. I slept there once. I woke up with a frog in each boot.
mark|The Captain's Lookout|rojas: I've been on the river for thirty-five years, and I've only ever seen it from the bottom. Toucan house, and a star observatory on the very top. I'd like to see how we look to the stars.|+Toucan house;Star observatory ! => rojas: It's the same shape as the river! That bright bit in the sky, it bends the same way. I've been sailing under a map of it my whole life. I had to sit down.

= iquitos | .4 | l4.42,.28 3,.7 | 0 | .08 | harbor | tropic
tall|No road in|rojas: There's no road to this city! You come by boat, or you come by air, and everything you see had to be carried here by somebody like me. So I hope you packed light. Ha!
order|The floating market|rojas: Half of the houses here float. When the river comes up, so do they. I want a potato stall, and a tailor right on top of it, and if it floats away, I'll tow it back.|Tailor ^ Potato stall
calm|The manatee|kusi: Captain Rojas brought us on the boat! There's a baby manatee, and she's drinking out of a bottle, and she's holding it with her flippers! Look! Don't look too loud!
fixed|Everybody's presents|rojas: I've stopped at every village for a thousand kilometers, and they all had something for you. That one's from Wayra. He says to tell you that Button helped pack it.|Alpaca barn,Flute shop,Cloud terrace,Potato stall,Weaving studio,Toucan house,Hat maker
rescue|Two lines on the wall|rojas: You see that line on the wall? That's where the river came to last year. And you see that other line, up there? That's the year before. The man who built it only asked about last year.|R Tailor,Potato stall,Weaving studio
race|Mercer buys a boat|mercer: I've bought a boat. I'm going to sell the jungle, one piece at a time, and deliver it. // rojas: Son, that's my boat. I only let you sit in it. // mercer: Then we'll race for it.|mercer
side|The bend in the river|ines: I've come up here to write about you. I've told my editor that it's a nice story again, and he's worried about me. The river bends here, and it's eaten everything but one little shelf. So. No pressure.
mark|The River Star|rojas: There are people out there on the water at night with no lights at all. I'd like to give them one. Potato stall, so nobody goes hungry, and a star observatory on the very top, with the lamp left on. // dolores: We can do that.|+Potato stall;Star observatory ! => ines: Here's my headline: "You Can See It From the River." I got a letter from a man nine hundred kilometers away. He said, yes, you can. // dolores: That's five countries. There's a lady in London who'd like a word with us about the weather.
`, uk: `
= london | 0.3 | f3 | 0 | 0 | gothic | green
@ pem Mrs. Pemberton|#f2cdb0|#e6e0da|#8fa3c8|bun
@ hargreaves Inspector Hargreaves|#efc4a0|#6b5a4a|#b09a78|slick
tall|A touch of weather|pem: You'll be the builders. Come in, mind the step. I'm afraid we've got a bit of fog, and it comes right down over the top of everything. You can't see a thing until it lifts. // dolores: So when you know it's coming, have a good look at where the building is, and remember it.
order|A proper tea|pem: I've let rooms in this house for forty years. I'd like a tea room, and a family flat somewhere above it. My lodgers can come down for a biscuit, and I can keep an eye on them.|Family flat > Tea room
calm|The guard at the gate|pem: That young man in the big hat isn't allowed to move. He's been standing there since six. There's a wasp on his nose. Please don't make things any harder for him.
race|The other landlady|pem: Mrs. Crisp across the road's putting on two more floors. She says it's for her nephew. She hasn't got a nephew. I've known that woman since school.|pem:Mrs. Crisp
fixed|The evidence room|hargreaves: Hargreaves, of the police. The evidence room's been flooded. It's all solved, these, nobody wants them back. I'd be obliged if you didn't touch the handle on that one.|Detective's office,Umbrella shop,Tea room,Tailor,Newsroom,Haunted hotel
rescue|The crooked lodging house|hargreaves: I was called out to this one in the night. Nobody's hurt. The lady on the top floor rang to say that her bath had moved. It had.|L Tea room,Umbrella shop,Tailor
side|Fog on the river|hargreaves: There's a wharf down by the river where the fog hardly ever lifts. I followed a man in there once. I followed him for twenty minutes, and then I found out it was a lamppost.
mark|The Clock and Kettle|pem: The whole city sets its watch by one big bell, and he's being mended. I thought that we might help out. Tea room in it, naturally, and a clock works on the very top.|+Tea room;Clock works ! => pem: It was four minutes fast on the first day, so the whole of London had its tea early. Nobody complained at all.

= brighton | 0.3 | f3 4,.8 | 0 | 0 | harbor | green
@ poppy Poppy|#f2cdb0|#e0559a|#3a3a44|short
tall|Stones, not sand|poppy: All right? This is the beach. Yeah, it's stones. You get used to it. My band needs somewhere to practice, and every neighbor we've ever had has moved away. So, up?
order|Chips first|poppy: The drummer won't play till he's eaten. So we need a fish and chip shop, with a dance studio somewhere above it. And don't leave any chips out. The gulls are massive, and they've got no shame.|Dance studio > Fish and chip shop
calm|The gull|poppy: There's one on the crane right now, look. He's got somebody's whole sandwich. If you wake him up, he'll want yours as well, and he'll win.
race|The band next door|poppy: There's this other band, yeah, and they're called exactly the same as us. We had it first. Whoever's got the taller building keeps the name. We shook on it.|poppy:the other band
rescue|End of the pier|poppy: They built it on the end of the pier, and then the sea had a go at it. It's still standing, though, sort of. I respect that.|R Fish and chip shop,Arcade,Tea room
fixed|The pier's having a clear-out|poppy: My nan runs the pier. She says I can have this lot if I promise not to dye the dog again. He liked it! He looked brilliant!|Arcade,Roller coaster,Fish and chip shop,Juice stand,Umbrella shop,Popcorn factory
side|The far end of the seafront|pem: I came down for the sea air, and I can't see the sea. I can't see the air, either. It's only a mile that way, dear, and do take a cardigan.
mark|The Loud House|poppy: I want a place where you can be as loud as you want, all night, and nobody knocks on the wall. Fish and chip shop, and a jazz club on the very top. We're not jazz. We'll ruin it, it'll be great.|+Fish and chip shop;Jazz club ! => poppy: Somebody knocked on the wall. I went round to say sorry, and it was this little old lady, and she wanted to know if we did requests.

= oxford | 0.31 | f3 | 0 | 0 | gothic | green
@ okafor Professor Okafor|#5d3a28|#a8a29c|#6b3a4a|short
@ priti Priti|#b97a50|#2a2024|#3f8a7a|long
tall|Eight hundred years of books|okafor: We've got a library here with thirteen million books in it, and every week a thousand more arrive. I did the sums last night, and I'm afraid that the only answer is you.
order|The bookshop|priti: I run a little bookshop, and it's full. I can't open the door all the way. So, a print shop, please, and a tea room right on top of it. People buy more books if they're sitting down.|Tea room ^ Print shop
calm|Exams|okafor: There are two hundred students in there writing about the same four lines of Latin. It's so quiet that I can hear them regretting things. Let's not add to it.
fixed|The college attic|okafor: We opened the attic for the first time since 1790. There was a stuffed crocodile, a great deal of port, and all of this. The crocodile's staying with me.|Wizard's study,Clock works,Print shop,Meteorite museum,Detective's office,Dentist
race|The boat crew|priti: The rowing team wants a boathouse on the same bit of river. They're up at five, they're all seven feet tall, and they say "morning" in one voice. I've got a stepladder and a flask. Let's go.|priti:the rowing team
rescue|Bicycles|priti: Everybody leaned their bicycle on it. That's all it was. One bicycle doesn't weigh anything, and then it was term time, and there were four hundred.|L Print shop,Tea room,Studio flat
side|The wet meadow|okafor: The college owns a meadow. Nothing's ever been built on it. There's a cow, and there's fog, and a rule from 1562 that says you mustn't upset the cow.
mark|The Last Shelf|priti: I want one building where every book gets a shelf, even the boring ones. Print shop in it, and a wizard's study on the very top, with the comfy chair.|+Print shop;Wizard's study ! => okafor: I've found a book in there that I've been looking for since I was nineteen. It was mine. I'd lent it to somebody. She's married to me now, and she never said a word.

= bath | 0.31 | f3 | 0 | .1 | rows | green
@ nigel Nigel|#f0c6a2|#b9b0a4|#7a8f5a|bald
tall|Hot water for nothing|nigel: The Romans found hot water coming up out of the ground here, and they never wanted to go home. It does make the soil a bit soft. Nice for my leeks. Not so nice for you.
order|The Roman way|nigel: My wife says we should have a proper spa. Cave pool at the bottom somewhere, and a tea room above it. You get very hot, and then you have a very hot drink. I don't make the rules.|Tea room > Cave pool
calm|The giant leek|nigel: That's my leek. He's four foot nine. The show's on Saturday, and he mustn't be shaken, or shouted at. I've been reading to him. He likes the racing results.
race|Mr. Blight|nigel: There's a man called Blight, and he's got a leek as well. He's building a tower to keep it in. His is fed on beer. I don't think that's right, and I don't think it's fair on the leek.|nigel:Mr. Blight
fixed|The period drama|priti: They've been filming one of those dramas with the bonnets, and they've finished. They left the sets, and a horse. Somebody's come back for the horse.|Tailor,Dance studio,Tea room,Grandma's parlor,Flower shop,Umbrella shop
rescue|Roman concrete|nigel: The bottom half's Roman, and it's perfect. The top half's from 1983. I'm not going to say who did it. He's a member of my allotment.|R Tea room,Tailor,Umbrella shop
side|Behind the hot spring|nigel: It's steam as well as fog back there. You can't tell where one stops and the other starts. I lost a wheelbarrow in it in March.
mark|The Warm House|nigel: I'd like somewhere warm for the whole allotment society. We're outside a lot. Cave pool, and a greenhouse on the very top. And if my leek happened to live in it, well, who'd know?|+Cave pool;Greenhouse ! => nigel: First prize! Six foot one! Blight came over and he shook my hand, and then he shook the leek. He's not a bad man.

= cardiff | 0.32 | f3 | 0 | 0 | harbor | green
@ gwen Gwen|#f0c6a2|#7a3a2a|#c8453a|curly
tall|Bring your voice|gwen: Oh, lovely, you're here! There's a match on, so everybody's in red and everybody's singing. You don't need to know the words. Just open your mouth and mean it, and build it high, will you?
order|Choir practice|gwen: There's ninety of us in the choir, and we practice in a garage. I want a jazz club right on top of a bakery. You can't sing on an empty stomach, and you can't sing on a full one. It has to be one bun.|Jazz club ^ Bakery
calm|The soloist|gwen: Little Dafydd's singing on his own for the first time. He's six. He's got his eyes shut and his fists in his pockets. If you drop anything, I'll drop you.
race|The other choir|gwen: They're all men, and they're ever so good, and they know it. Their hall's got a balcony. I'm not competitive. I've just got a feeling about balconies.|gwen:the men's choir
rescue|Sing it straight|gwen: We hit a low note in there, all ninety of us, and I felt the floor go. It was the best note we've ever done. We've been asked not to do it again.|L Bakery,Fish and chip shop,Tea room
fixed|The castle jumble sale|gwen: They're clearing out the castle, and everything's a pound. I only had eleven pounds on me, or you'd have got the drawbridge.|Castle hall,Bakery,Jazz club,Umbrella shop,Tea room,Hat maker
side|Out on the headland|gwen: It's beautiful out there, or so I'm told. I've been nine times, and I've never once seen it. You can hear the sea, and you can hear a sheep, and you hope the sheep knows where the edge is.
mark|The Singing House|gwen: I want the kind of place where you go in on your own and you come out with your arm round somebody. Bakery in it, and a jazz club on the very top with all the windows open.|+Bakery;Jazz club ! => gwen: They all came, the men as well, and we did it together, the low one. And it held! You should have heard it, love. They heard it in England.

= plymouth | 0.32 | f3 3,.9 | 0 | 0 | harbor | green
@ ashby Lord Ashby|#f2cdb0|#d9d0c4|#4a5a3f|slick
tall|The old harbor|ashby: Ashby. Lord Ashby, if you like, though it doesn't pay anything. I've got a castle, a title and nine buckets. They're for the roof. I'm told that you're rather good with roofs.
order|Visitors|ashby: If I let the public in, I can pay for the heating. So I'd like a castle hall, and a tea room somewhere below it. They have to walk past the tea to get to the history. My idea!|Castle hall > Tea room
calm|The ship in the bottle|ashby: My grandfather's spent sixty years putting that ship in that bottle. There's one sail left. He's holding his breath. He's ninety-four, so I do wish that he wouldn't.
race|The National Trust lady|ashby: She's got a clipboard, and she's doing up the house next door. She's got a gift shop. They've got fudge. I've only got buckets. I simply can't lose to fudge.|ashby:the lady with the clipboard
fixed|The east wing|ashby: I had an east wing until Thursday. The ceiling's come down, so we may as well use what was under it. Don't worry about the ghost. He's gone to live in the west one.|Castle hall,Haunted hotel,Tea room,Clock works,Hat maker,Bowling alley
rescue|The west wing|ashby: Yes, well. This is the west one. I did say to the ghost.|R Tea room,Haunted hotel,Hat maker
side|The lighthouse rock|macleod: I was passing with a load of fish, and I can't see my own hand. There's a rock out there, and it wants something on it that people can see. I'd have said a light. You do what you're good at.
mark|The New East Wing|ashby: I'd like it to be a proper one this time, so that my children could have it, if they ever speak to me. Castle hall in it, and a penthouse on the very top, with no buckets at all.|+Castle hall;Penthouse ! => ashby: It rained all night, and I lay there and waited for the drip. And there wasn't one! I couldn't sleep a wink. I've put out a bucket, just for the company.

= birmingham | 0.33 | f3 | 0 | 0 | glass | green
@ desmond Desmond|#6a3f2a|#4a4040|#3f5f9a|cap
tall|Number eleven|desmond: I drive the number eleven bus. It goes all the way around the city and back to where it started, and I've done that for twenty-nine years. I'd like to try going up for a change!
order|End of the line|desmond: My bus needs a bed for the night. So a bus garage, and a noodle bar somewhere above it. When you finish your shift at one in the morning, you want something hot that you didn't have to cook.|Noodle bar > Bus garage
calm|The sleeping passenger|desmond: There's a lady on my back seat who's been around four times now. She's got two jobs and three kids, and she's fast asleep. I'm not stopping, and you're not waking her.
race|The tram drivers|desmond: They've got a bell, they've got rails, and they think they're it. They said a bus driver couldn't build a bus stop. I've brought forty bus drivers, and we've got sandwiches.|desmond:the tram drivers
fixed|Left on the bus|desmond: You know people leave umbrellas on the bus. That's fine, that's normal. But how do you get off and forget a whole detective's office? How do you even get on with it?|Umbrella shop,Detective's office,Tailor,Bus garage,Noodle bar,Dance studio,Dentist
rescue|Somebody reversed|desmond: It wasn't me. I'm not saying who it was. I'm saying that he's very sorry, and he's only been driving for a week, and it's a very big bus.|L Noodle bar,Umbrella shop,Tailor
side|Under the big junction|desmond: There are so many roads crossing over each other here that they named it after spaghetti. There's a bit of ground right in the middle of it. In the fog, you just hear the traffic going over, like the sea.
mark|The Last Stop|desmond: I want the end of the line to be somewhere you'd actually want to go. Bus garage in there, and a cinema on the very top, and your ticket gets you into both.|+Bus garage;Cinema ! => desmond: That lady from the back seat came. She woke up at the last stop, and she looked around, and she took her shoes off and watched two films. I've never been prouder of a bus.

= liverpool | 0.33 | f3 3,.9 | 0 | 0 | harbor | green
@ jez Jez|#e6b48c|#5a3a28|#c8a03a|cap
tall|Start of the tour|jez: Our band's on tour. Well, it's me and a van. The biggest band ever came from this city, and I've stood outside all of their houses. I want to play on a roof. So I need a roof.
order|Backstage|jez: I've got to have a studio flat to write songs in, and a fish and chip shop right under it. I've written eleven songs, and nine of them are about chips. I write about what I know.|Studio flat ^ Fish and chip shop
calm|The ferry|desmond: I'm on my holidays. I'm a bus driver, and I've come to look at a boat. He's bringing her in now, in this fog, with about a foot to spare on each side. That's an artist, that is. Hush.
race|The tribute act|jez: There are four lads who dress up as the famous ones, and they're dead good, and they're building a stage. How am I meant to compete with that? They've got the haircuts!|jez:the tribute act
fixed|Out of a shipping container|jez: I thought I was buying guitars. It said guitars on the side. I've opened it now, and I've been crying, and I've been laughing, and there's one guitar.|Jazz club,Fish and chip shop,Bus garage,Cat hotel,Umbrella shop,Arcade
rescue|The dock wall|desmond: They built it on the old dock, and the old dock's mostly water with a lid on. I asked a man about it, and he said, don't jump.|R Fish and chip shop,Cat hotel,Umbrella shop
side|The end of the docks|jez: It's so foggy out there that the ships have to hoot at each other. It's always the same two notes. I've nicked it for a chorus. Don't tell the ships.
mark|The Rooftop|jez: This is it. A jazz club, because you've got to respect the old stuff, and a penthouse on the very top, so I can climb out of the window and onto the roof with my guitar.|+Jazz club;Penthouse ! => jez: I played for forty minutes, and the police came up, and I thought, here we go. They wanted the one about chips again.

= belfast | 0.34 | f3 | 0 | 0 | harbor | green
@ niamh Niamh|#f2cdb0|#3a2a24|#d9822f|bun
tall|Two yellow giants|niamh: See those two big yellow cranes? I drive the one on the left. We built the most famous ship in the world here, and before you say anything, she was fine when she left.
order|Shift change|niamh: There's four hundred of us coming off shift at once, and we're all starving. Fish and chip shop, please, and a tea room somewhere above it. One's for your dinner, and one's for complaining about it.|Tea room > Fish and chip shop
calm|The last rivet|niamh: My granda's putting in the last rivet on his last ship. Forty-eight years. He said he wouldn't cry, and he's crying. Just give him a wee minute.
race|The crane on the right|niamh: Colm drives the other one. We've been up there ten years, waving at each other. I've never spoken to the man. He sent over a note today, and all it says is, "Race you."|niamh:Colm
rescue|A good strong lean|niamh: The fella who did that one builds boats, and boats are allowed to lean. I told him that houses have a different set of rules. He said that's no way to live.|L Tea room,Umbrella shop,Fish and chip shop
fixed|The captain's cabin|niamh: They fitted out a ship for some millionaire, and then he went off boats. So that's his bowling alley, and that's his cinema. I think the cat hotel was going to be for one cat.|Bowling alley,Cinema,Cat hotel,Tea room,Umbrella shop,Hat maker
side|The giant's steps|niamh: There's a place up the coast made of stone steps, thousands of them, and they say a giant put them there so he could walk to Scotland. You could build on the third one along. He's never complained.
mark|The Third Crane|niamh: I want something as tall as those cranes that isn't for work. Fish and chip shop at the bottom somewhere, and a dance studio on the very top. And it's got to have a good view of both of them.|+Fish and chip shop;Dance studio ! => niamh: He was up there. Colm. He's shorter than I thought, and he can't dance at all. We were up there till it got light.

= glasgow | 0.34 | f3 4,1 | 0 | 0 | rows | green
@ hamish Hamish|#e6b48c|#f0ebe2|#3f6a5a|cap
tall|Rain with fog on top|hamish: I've come down off my hill for the day, and I don't care for it. There are too many people, and they all want to talk to me. They're awful friendly. It's exhausting. Get me up high.
order|The umbrella man|hamish: There's a fella here sells umbrellas out of a suitcase, and he's never once been dry himself. He deserves an umbrella shop. And put a tea room right on top of it, so he can warm his feet.|Tea room ^ Umbrella shop
race|The comedians|jez: I did a gig here, and the crowd was funnier than me. Now two of them are building something, and they haven't stopped laughing once. I don't know what's so funny. I think it might be me.|jez:the two comedians
calm|The traffic cone|hamish: There's a fine statue of a duke on a horse, and somebody's climbed up and put a traffic cone on his head. They do it every night. He's up there now with the cone. Let the man work.
fixed|The shop that sells everything|hamish: I went in for a packet of nails. That's all I wanted, a packet of nails. They're very good salesmen in this town.|Umbrella shop,Tailor,Bus garage,Fish and chip shop,Arcade,Basketball court
rescue|Held up by the neighbors|hamish: The folk next door have been leaning on it since Tuesday, in shifts. They've got a rota. They brought me a pie. You'd better sort it out before I start to like it here.|R Umbrella shop,Tailor,Tea room
side|The shipyard ramp|niamh: I came over on the ferry to look at their cranes. They're very nice. They've a ramp down to the water here, and it's all fog and seagulls, and you can hear a fella playing the pipes. We never found him.
mark|The Warm Welcome|hamish: They wouldn't let me pay for anything. Not once. So I'd like to leave them something. Umbrella shop in there, and the greenhouse on the very top, so there's one place in this city where the sun's out.|+Umbrella shop;Greenhouse ! => hamish: I've said that I might come back in the spring. They cheered. I've never been cheered for going home before, or I don't think that's what it was for.

= inverness | 0.35 | f2 | 0 | 0 | lake | green
tall|My hill|hamish: This is my hill, and those are my sheep, and that down there's the loch. You've heard about what's in the loch, I suppose. Everybody has. I've lived here for seventy years, and I'll tell you nothing.
calm|Did you see that?|hamish: There's a wee ripple out there. It's likely just a duck. It's a very long duck. I'm going to stand here quietly for a while, and I'd take it as a kindness if you did the same.
order|Something for the sheep|hamish: They're outside all winter, and they never say a word about it. A weaving studio's no use to me, they'd take it personally. Put in a tea room, and a castle hall right on top. They can use the hall.|Castle hall ^ Tea room
race|The monster hunter|hargreaves: I'm on leave. I'm not here about the monster. But there's a fellow with a boat and a lot of cameras, and he's putting up a watchtower, and I don't like his mustache.|hargreaves:the monster hunter
fixed|Out of the loch|hamish: The water was low this summer, so you could see the bottom. Well, some of the bottom. All of this was on it. I didn't look any further than that, and neither should you.|Tea room,Castle hall,Meteorite museum,Umbrella shop,Cave pool,Clock works
rescue|The sheep got in|hamish: I left the gate open, and they all went to the same end, because one of them had. They were in there for a week before I thought to look.|L Tea room,Umbrella shop,Clock works
side|The wee island|hamish: There's an island in the loch, and it isn't on the map. Some days it isn't there either. It was there this morning, so I'd be quick, and I'd not tie anything to it.
mark|The Loch House|hargreaves: I've watched that water for nine days, and I've filled four notebooks. I'd like somewhere dry to do it from. Detective's office in it, and a whale tank on the very top. You never know. It might want to come in.|+Detective's office;Whale tank ! => hamish: The inspector saw it. He'll not say so. He's torn up his notebooks, and he's bought himself a wee house by the water, and he waves at night.

= aberdeen | 0.35 | f3 3,1 | 0 | 0 | harbor | green
tall|The gray city|niamh: The whole place is built out of gray stone, and it glitters when the sun comes out. I asked when that is, and they all looked at each other. Somebody said, June?
order|Dinner at sea|niamh: The fellas on the oil rigs get home after three weeks, and they want two things. Fish and chip shop, and a family flat right on top of it. I'll let you guess which one they go to first.|Family flat ^ Fish and chip shop
calm|The dolphins|hamish: There are dolphins in the mouth of the harbor. I'm a sheep man myself. But one of them looked at me, and I took my hat off. I don't know why. It seemed the right thing.
fixed|Off the supply boat|niamh: The weather was too bad for the boat to go out, so it's turned around and brought everything back. It's all marked urgent. It's been urgent since October.|Tea room,Fish and chip shop,Detective's office,Umbrella shop,Hockey rink,Log cabin
race|The oil company|niamh: They've got helicopters, and they've got a canteen with four kinds of pudding. I've got you. So will I go and tell them that they've lost, or will we wait and let it be a surprise?|niamh:the oil company
rescue|Battered|hamish: They'll put batter on anything in this town. I had a pizza in batter. I don't know if that's what's wrong with the building, but it was leaning when I came out, and so was I.|R Fish and chip shop,Umbrella shop,Tea room
side|The rocks by the castle|ashby: There's a ruined castle on a rock out there, and do you know, it's in better shape than mine. You could squeeze in next to it. I went to have a look, and I couldn't see it until I walked into it.
mark|The Harbor Lamp|niamh: When you've been out there for three weeks in the dark, you want to see something with its lights on. Family flat, for the wee ones to wait up in, and a castle hall somewhere above it, all lit up.|Castle hall > Family flat => niamh: A whole boat of them came in last night. There was a wee girl up in the window in her pajamas, jumping up and down. I've something in my eye. It's the wind.

= edinburgh | 0.36 | f3 | 0 | 0 | chateau | green
tall|The biggest festival there is|jez: There are three thousand shows on here at the same time, and I'm in one of them, and last night there were two people. One of them was the other one's dad. I need a bigger sign. Like, a building.
order|The case of the missing crown|hargreaves: The crown jewels are up in that castle. They're all accounted for. I've counted them. I'd still like a detective's office, and I'd like it somewhere above a castle hall, where I can go on counting.|Detective's office > Castle hall
calm|The one o'clock gun|hargreaves: They fire a cannon from the castle every day at one. Everybody jumps. It's five to one, and the man's just picked up the shell. I'd sooner that he wasn't startled first.
race|The street magician|jez: He can do a card trick while he's on a unicycle, and now he's building a theater, and he's doing that on the unicycle too. I can play four chords. I know four chords. Come on.|jez:the street magician
fixed|The props department|jez: The festival's over, and everybody just sort of went home, and they've left a city's worth of stuff behind. That one might still have an actor in it. I'd knock.|Castle hall,Haunted hotel,Wizard's study,Umbrella shop,Jazz club,Fish and chip shop
rescue|Built on an old street|hargreaves: There's another street underneath this one. They built on top of it, and they forgot to mention it. I found it myself. I found it with my left leg.|L Umbrella shop,Jazz club,Tea room
side|Up on the old volcano|hamish: It's a volcano, right in the middle of the city. It's been asleep for three hundred million years, and the folk go up it with sandwiches. You'll get a bit of a breeze. You'll get a bit of everything.
mark|The Main Stage|jez: I want a stage that anybody can have a go on. Even if they're rubbish. Especially if they're rubbish. Castle hall for the crowd, and a jazz club on the very top.|+Castle hall;Jazz club ! => jez: There were nine hundred people there. I did all four chords. And somebody shouted for another one, and I said, I don't know another one, and the whole place sang the first one back to me.

= newcastle | 0.36 | f2 | 0 | 0 | bridges | green
tall|Seven bridges|desmond: I've swapped routes for the week, just to see what it's like up here. It's two degrees, and nobody's wearing a coat! I've got three on. There's a young lady over there in a T-shirt, and she asked me if I was feeling all right.
calm|The bridge tips up|desmond: There's a bridge here that tips up like an eye opening, so the boats can go under it. It's doing it now. The whole street's stopped to look. I've seen it eleven times, and I'd like to see it twelve.
order|Night out|poppy: We're playing here tonight, and nobody's going home. So I need a bus garage, and a dance studio somewhere above it. That way, when it finishes, you just fall down the stairs and onto the bus.|Dance studio > Bus garage
race|The brass band|poppy: They're all about seventy, and they've got tubas, and they are so much louder than us. I've never been so jealous of anyone in my life. They want a practice hall too. I don't think we can win. Let's win.|poppy:the brass band
fixed|The coal boat|desmond: This old boat used to carry coal, and it's been empty since 1984. Only it isn't empty. I think that somebody was going to open a shop. I think that they were going to open all of them.|Bus garage,Tea room,Tailor,Fish and chip shop,Umbrella shop,Pizza kitchen,Hat maker
rescue|Under the bridge|desmond: The trains go over it every four minutes. You can't put a cup down. The man on the second floor's been holding the same cup of tea since I got here.|R Tea room,Tailor,Umbrella shop
side|The long stone pier|poppy: You walk out on it, and the sea just comes over your head. And at the end there's a load of fog, and this old guy, fishing in shorts! Shorts!
mark|The Eighth Bridge|desmond: They've got seven bridges to go across. I'd like to build them one to go up. Fish and chip shop in it, and a penthouse on the very top, so you can see all seven lit up at night.|+Fish and chip shop;Penthouse ! => desmond: I can't drive anywhere now without somebody saying, all right, Des? I'm only here for the week! I've asked for another week.

= york | 0.37 | f3 | 0 | 0 | gothic | green
tall|Mind the ghosts|ashby: They say that this is the most haunted city in the country. I've brought mine along, as it happens. He was getting lonely. He's in the back of the car. He won't be any trouble.
order|The chocolate smell|priti: The whole city used to smell of chocolate, from the factory. I want to bring it back. Bakery, with a popcorn factory right on top, and we'll do them both in chocolate. I've thought of nothing else since the train.|Popcorn factory ^ Bakery
calm|The stained glass|priti: There's a window in there the size of a tennis court, and it's six hundred years old, and they're putting the last piece back. She's on a ladder. It's the blue one. I can't look.
race|The Vikings|ashby: There's a club that dresses up as Vikings at the weekend. They've got axes, and beards, and they were terribly polite. They've said that they'll have it up by teatime. I do believe them.|ashby:the Vikings
fixed|My ghost's belongings|ashby: He's told me that he'd like to settle here, so I've brought his things. I didn't know he had a roller coaster. We've lived together for forty years. You never really know a person.|Haunted hotel,Roller coaster,Castle hall,Clock works,Tea room,Grandma's parlor
rescue|The leaning street|priti: The houses here lean in so far that you can shake hands across the street. It's very famous. That one's stopped shaking hands, though, and it's about to hug somebody.|L Tea room,Bakery,Umbrella shop
side|On top of the old wall|hargreaves: There's a wall around the city, and a path along the top of it. I've had nineteen reports of a headless man up there, in fog. He waved at me. I thought that was decent of him.
mark|The Happy Haunting|ashby: I'd like him to have friends. He won't say so, but he sighs. So let's have a haunted hotel, and a castle hall somewhere above it. And do leave the lights off. He's shy.|Castle hall > Haunted hotel => ashby: I went up to say good night, and I could hear dancing. There was nobody there, of course. But someone had put out a chair for me.

= manchester | 0.37 | f2 | 0 | 0 | glass | green
tall|Home game|jez: This is me! This is home! That's my mum's house, and that's where I learned to play, and that's where I got told to stop. It's raining. It's always raining. I've missed it so much.
order|Mum's rules|jez: My mum says that if I'm going to have a party, there's got to be grandma's parlor, for my nan, and it's got to be right on top of a tea room. And shoes off. All of you. Even the crane.|Grandma's parlor ^ Tea room
race|Red and blue|desmond: Half this city wears red, and the other half wears blue, and you mustn't ever ask somebody why. Both sides want a clubhouse. I'm wearing green. I've never felt so alone in my life.|desmond:the blue side
calm|The penalty|desmond: I'm on the bus, and the whole bus is listening to one man's radio. It's the last kick of the match. Nobody's breathing. I've pulled over. I'm allowed to, I'm the driver.
fixed|The old cotton mill|jez: They're turning the mill into flats, so they've got to empty it. My great-nan worked on that floor there, for fifty years, in clogs. So we're going to be really careful with it, yeah?|Weaving studio,Tailor,Umbrella shop,Bus garage,Jazz club,Tea room,Studio flat
rescue|The party house|jez: All right, so that's my flat. Everybody was on one side, because that's where the crisps were. In my defense, it was a really good playlist.|R Umbrella shop,Tea room,Studio flat
side|By the ship canal|niamh: They wanted to be a port, and they're nowhere near the sea. So they dug one! Thirty-six miles of it! I've never respected a city so much. There's a wee bit of fog on it. There's all of it, actually.
mark|The Homecoming|jez: My mum's never seen me play. She says she's busy. She isn't busy. So I want it right there, where she can see it from her kitchen. Tea room in it for her, and a jazz club on the very top.|+Tea room;Jazz club ! => jez: She came in her slippers. She stood at the back. I did the one about the chips, and she knew all the words! She'd been listening through the door the whole time.

= cambridge | 0.38 | f2 | 0 | .1 | gothic | green
tall|The other place|okafor: I'm not supposed to be here. I'm from Oxford, and we've been rivals for eight hundred years. I've come in disguise. It's a hat. Would you hurry, please? I think that the porter knows.
order|Falling apples|okafor: A man sat under a tree here, an apple hit him on the head, and he worked out why we don't float away. I want a greenhouse, and a wizard's study somewhere below it. Then we'll see what else falls on people.|Greenhouse > Wizard's study
calm|Punting|priti: You stand on the back of a boat, and you push it along with a pole. I've been doing it for eleven minutes, and I've lost the pole. It's all right. I'm just going to drift, and nobody's going to make any waves.
fixed|The professor's rooms|okafor: An old friend's retiring, and he's never thrown out a piece of paper. We found a sandwich that was marking a page. He's asked for the sandwich back.|Wizard's study,Print shop,Umbrella shop,Tea room,Meteorite museum,Clock works
race|The rival professor|okafor: She discovered a comet. I discovered one the week after, and it was the same comet. She's been very gracious about it for thirty years, and I can't stand it. She's building an observatory.|okafor:the other professor
rescue|The night climbers|priti: The students climb up the buildings at night and leave things on the roof. They once put a car up there. I think that this might have been the night they put up the piano.|L Umbrella shop,Tea room,Print shop
side|Out on the marsh|nigel: It's as flat as a plate out here, and it's black soil, the best in the country. It's very soft, and you can't see past your own elbow. I've brought some leeks. I thought they'd like to see it.
mark|The Meeting House|okafor: Eight hundred years is long enough. I'd like one building that belongs to both of us. Print shop, for the books that we'll argue over, and a tea room somewhere above it, for afterward.|Tea room > Print shop => okafor: She came. We had tea. I told her about the comet, and she said, I know, dear, I saw your window lit up that night. I've never told anybody, either.

= norwich | 0.38 | f2 4,.9 | 0 | 0 | rows | green
tall|A flask for the road|pem: I've come up on the train, dear, I didn't like to think of you finishing without a flask. Everybody's here. They're all in the fog somewhere. I can hear that boy with the guitar.
order|Nelson's hat|ashby: We had an admiral from around here, and he had a very good hat. I'd like a hat maker, and a castle hall right on top. I've borrowed some chairs, and I've borrowed the castle.|Castle hall ^ Hat maker
calm|The bittern|nigel: There's a bird out in those reeds that nobody ever sees. It goes "boom," like somebody blowing over a bottle. I've waited for it for thirty-one years. Did you hear that? Don't say anything. Did you hear that?
fixed|Everybody brought something|gwen: We've had a whip-round, love! The umbrella shop's from Glasgow, and the bus garage is from Des, and he's been crying about it all morning. Put them somewhere nice.|Umbrella shop,Bus garage,Fish and chip shop,Tea room,Detective's office,Castle hall,Jazz club
race|Mercer sells the fog|mercer: I've been putting it in jars. Genuine fog, five pounds. Nobody's noticed that it's just a jar. And now I'll need somewhere to keep them. // hargreaves: I've noticed, sir. I've been standing behind you since Tuesday.|mercer
rescue|The windmill|nigel: It used to be a windmill. They took the sails off, and they put some floors on, and nobody told the building. It still turns to face the wind.|R Umbrella shop,Hat maker,Tea room
side|The sinking coast|pem: The sea takes a little bit more of it every year. There's a whole town out there under the water, and they do say that on a quiet night you can hear the church bells. I'd keep well back from the edge, dear.
mark|The Last Cup|pem: I think that we should all sit down together, before you go. Tea room, with every chair we can find, and a clock works on the very top, set a little bit slow, so you needn't leave just yet. // dolores: I'm not crying. It's foggy.|+Tea room;Clock works ! => pem: There's always a bed for you at mine, dear. Mind how you go. // dolores: That's six countries. We've had a letter from Paris. It's four pages long, and as far as I can tell, it's about a cheese.
`, fr: `
= paris | .31 | p2 | 0 | 0 | rows | green
@ fournier Madame Fournier|#f2cdb0|#1a1a1f|#2a2a33|short
@ bastien Bastien|#e6b48c|#6b4a30|#5f86b5|short
tall|Madame has notes|fournier: I'm the critic for the newspaper. I saw your work in London. It was foggy, which was the best thing about it. Here, you don't put two of the same thing next to each other. Food on top of food! Were you raised in a barn? // dolores: So mix them up. They'll let a couple go by, and then they walk.
order|A room to starve in|bastien: I'm a painter, and I'm very poor, and it's wonderful. I want a painter's attic, and a crêpe stand somewhere under it. I don't have any money, but I can smell for free.|Painter's attic > Crêpe stand
calm|The portrait|bastien: She's been sitting still for three hours, and I've nearly got the nose. Please. It's the first nose I've ever got.
race|The other critic|fournier: He writes for the other newspaper. He gave a soufflé four stars. I was there. It was a two. Now he thinks that he knows about buildings.|fournier:the other critic
fixed|After the fashion show|fournier: It lasted eleven minutes, and it cost four million, and they've left it all on the sidewalk. Typical. Take it away, but do take it away in the right order.|Fashion studio,Perfume shop,Painter's attic,Crêpe stand,Dance studio,Flower shop
rescue|An artistic lean|bastien: My friend says it isn't crooked, it's a feeling. I lived in it for a winter. The feeling was that all of my soup went to one end.|R Crêpe stand,Painter's attic,Tailor
side|The lot behind the cabaret|bastien: They change the show every night, and they want it all different, every floor. They won't put up with a thing. I painted their sign once. They sent it back nine times.
mark|The Little Iron Tower|fournier: We already have a very tall tower. We hated it, you know. We wrote letters. Give us a ballroom, and a painter's attic on the very top, and I'll tell you in a hundred years if I like it.|+Ballroom;Painter's attic ! => fournier: I've written the review. It says, "It could have been worse." People are stopping you in the street to shake your hand. That's why.

= reims | .32 | p2 | 0 | 0 | gothic | green
@ petit Monsieur Petit|#f0c6a2|#e6e0da|#4a5a7a|slick
tall|Bubbles|petit: Good day! Monsieur Petit, of the Hotel Petit. It isn't a small hotel, that's only my name. Everybody's disappointed when they see me, too. I'd like a taller one, please.
order|The cellars|petit: We've got two hundred kilometers of cellars under this town, all full of bottles. I want a cheese cellar, and a ballroom somewhere above it. You know how it goes. First you have a little cheese.|Ballroom > Cheese cellar
calm|Don't shake the bottles|petit: There are nine thousand bottles of champagne just behind that wall. If one goes, its neighbor goes, and then that one's neighbor goes. My uncle was in there in 1962. They found his hat.
fixed|The coronation box|petit: They used to crown the kings here. Nobody's been crowned for two hundred years, and somebody still has to dust it all. It's me. I'm tired of the dusting.|Hat maker,Ballroom,Crêpe stand,Clock works,Painter's attic,Greenhouse
race|The Grand Hotel|petit: It's across the square, and it's called the Grand, and it's smaller than mine! I've measured it at night. Let's show them which one of us is petit.|petit:the Grand Hotel
rescue|Popped|petit: It was my uncle's house. I don't need to tell you what he kept in the basement.|L Perfume shop,Crêpe stand,Studio flat
side|Above the old chalk mine|fournier: I've come for the champagne, and I've stayed to complain. The ground's all holes, and the neighbors are all experts. I'd hurry. I've told them that you're coming.
mark|The Tall Petit|petit: All my life they've called me the little one. So I'd like a cinema in there, and a penthouse on the very top, and my name on the bell. Just the name. They can work it out for themselves.|+Cinema;Penthouse ! => petit: A man looked all the way up it, and he said, which one of you is Petit? I said, I am. And he took off his hat.

= lille | .32 | p2 | 0 | 0 | rows | green
@ colette Colette|#f2cdb0|#c9a06a|#d9b45a|bun
tall|It smells stronger up here|colette: Hello, my darlings! I sell cheese, and I sell the strong ones. The stronger it smells, the more I love it. They won't let me on the train anymore. So I'd like somewhere high, with a breeze.
order|Cheese first|colette: A cheese cellar, of course. And then a flower shop right on top of it. That was my neighbors' idea. They all signed it.|Flower shop ^ Cheese cellar
calm|The giant's parade|colette: We've got giants here, made of wicker, eight meters high, and they get married and have children. One of them's going past your crane now, and the man inside him can't see a thing.
race|The mustard man|colette: He says that cheese doesn't need to smell, it needs mustard. He said that to my face! In front of the goats! Build, my darlings, build like the wind.|colette:the mustard man
fixed|The biggest flea market in Europe|petit: It goes on for a hundred kilometers, and I only came for a teaspoon. I've been walking since Friday. Will you please take this? My arms have gone.|Painter's attic,Cheese cellar,Hat maker,Arcade,Crêpe stand,Aviary
rescue|The neighbors leaned away|colette: I was only storing a few wheels of it on that side. Just the little ones. And over the years, the whole house sort of turned its face the other way.|R Cheese cellar,Tailor,Studio flat
side|Next to the town hall|colette: The mayor's office looks right out on it, and she's got opinions, my darlings. She sent back a fountain. But I know what she likes. She likes a bit of everything, and she likes it quick.
mark|The Big Cheese|colette: I want to put this town on the map, and I want them to be able to find it with their noses. Cheese cellar in it, and a greenhouse on the very top, with the windows open. That's for the neighbors.|+Cheese cellar;Greenhouse ! => colette: They've let me back on the train! I had to ride in the last car, by myself. But the conductor came by, and he bought a small one.

= rouen | .33 | p2 | 0 | 0 | gothic | green
tall|The same church, thirty times|bastien: There was a painter who came here and painted the same church thirty times, in different light. I've been here since the morning, and I've done the door. I need to get higher. I need to see more door.
calm|The light's changing|bastien: It's pink! It's only pink for about four minutes! Nobody walk in front of it. Nobody breathe on it. It's going, it's going. Oh, it's so good.
order|The clock in the street|petit: There's a clock over the main street, and it's only got one hand, and it's been right since 1389. I'd like a clock works, and a crêpe stand somewhere below it, so we can be on time for something nice.|Clock works > Crêpe stand
fixed|The prop room|bastien: The opera's moving, and they said I could have the scenery I painted for them. I painted a tree. They've given me all this, and the tree. I do like the tree.|Perfume shop,Ballroom,Painter's attic,Clock works,Bakery,Whale tank
race|The thirty-first painting|bastien: There's an American, and he's going to do all thirty in one weekend. He's got a folding chair, and a cooler. He's putting up a platform. I can't let him have my light.|bastien:the American painter
rescue|Crooked beams|petit: All of these houses are five hundred years old, and not one of them's straight. That's the charm of it. But that one's started to charm the house next door.|L Crêpe stand,Tailor,Painter's attic
side|The quay|fournier: The tide comes up the river as far as here, and so do the tourists. I've been asked to judge it. I've bought a new pen for it. That ought to worry you.
mark|The House of Light|bastien: I'd like a tower that looks different every hour of the day. Crêpe stand in there for the smell, and a painter's attic on the very top, with glass all the way around.|+Crêpe stand;Painter's attic ! => bastien: I sold one! I sold a painting! It's the door. A lady bought it. She said that it looked like a door.

= rennes | .33 | p2 | 0 | 0 | rows | green
@ yann Yann|#dca57c|#8a5a34|#3a4a7a|cap
tall|Crêpe country|yann: I'm Yann. I'm from the coast. I've come inland for a crêpe, and I don't mind telling you, I don't like not being able to see the sea. Can you get me high enough?
order|The right way around|yann: There are two kinds of crêpe, and one's got ham in it. If you mix them up, they'll ask you to leave. Crêpe stand, please, with a dance studio right on top of it. We've got a lot of dances, and they're all in a ring.|Dance studio ^ Crêpe stand
calm|The bagpipes are resting|yann: We've got bagpipes here, too. He's just put them down. He's gone for a drink of water. If we're very, very quiet, he might not remember where he left them.
fixed|Saturday market|colette: I came for the market, my darlings, and there were three hundred stalls, and I said yes at every single one. I can't say no. I've got the face for it.|Crêpe stand,Flower shop,Cheese cellar,Print shop,Dance studio,Painter's attic
race|The students|yann: It's sixty thousand students, and they've all got tomorrow off. They're building something in the square. I don't think that they know what it is. That's what scares me.|yann:the students
rescue|The ring dance|yann: They were all up there, holding hands and going around to the left. Always to the left. I did say, should we go to the right for a bit? Nobody heard me. It was the bagpipes.|R Crêpe stand,Dance studio,Flower shop
side|Behind the parliament|petit: There was a fire here in the old days, and they've been careful ever since. They'd like every floor to be different, and they've sent a gentleman with a checklist. He's got the same mustache as me. We're getting along.
mark|The Ring|yann: I want to dance in a big ring around the top of something, and see the sea. Crêpe stand for afterward, and a dance studio on the very top. And no bagpipes. All right. One bagpipe.|+Crêpe stand;Dance studio ! => yann: I saw it. It was a thin blue line, right at the edge. I stopped, and then the whole ring stopped, and we all just looked at it for a while.

= brest | .34 | p2 3,1 | 0 | 0 | harbor | green
tall|Where the land runs out|yann: That's better. Salt in your face. This is the end of the country, and the next thing's America. It blows a bit. My mother never once got her hat home.
order|Hot crêpes, cold sailors|yann: The boats get in at any hour. They want something hot, and then they want to lie down. Crêpe stand, and a studio flat right on top of it. It's twelve stairs. I've counted it out for them.|Studio flat ^ Crêpe stand
calm|The tall ships|yann: There are sixty old sailing ships coming in, and there's no engine on any of them. They're all holding their breath, and so's the wind, for once. Don't startle the wind.
race|The navy|yann: The navy's got a shipyard, nine cranes, and a band. I asked if they wanted a race, and they laughed. And the band laughed! Well, I've got a striped shirt, and I'm not afraid of a trombone.|yann:the navy
fixed|What the tide left|yann: My father always said that the sea gives back what it takes. It's taken four hats and an umbrella. I don't know who lost the bowling alley.|Hat maker,Bowling alley,Crêpe stand,Whale tank,Studio flat,Clock works
rescue|It only leans in the winter|yann: The fella who owns it says that it goes back in the spring. I've known him for twenty years. I've never seen it go back.|L Crêpe stand,Studio flat,Flower shop
side|The last lighthouse|yann: There's a rock out there, with a lighthouse, and the waves go right over the top of it. Next to it, there's another rock. Nobody's ever used the other rock. I've always felt a bit sorry for it.
mark|The Sailor's Mother|yann: My mother used to wait on the wall with a lamp. Every night, for thirty years. I'd like there to be somebody waiting. Grandma's parlor in it, and a clock works on the very top, with a light behind the face.|+Grandma's parlor;Clock works ! => yann: I came in last night in the rain, and I could see the time from nine miles out. I wasn't late. I wanted to tell her that.

= nantes | .34 | p2 | 0 | .1 | chateau | green
@ hugo Hugo|#f2cdb0|#c9954a|#d9574a|short
tall|The giant elephant|hugo: There's an elephant here, and it's as big as a house, and it's made of wood, and it walks! And it squirts water at people! It got me! Can you build something so that I can squirt it back?
calm|The elephant's asleep|hugo: They turn it off at night, and it closes its eyes. Look. It's got eyelashes! The man said that if there's a big bang, it thinks it's morning.
order|The inventor|hugo: I'm going to be an inventor. I need a wizard's study, and a print shop somewhere under it, for my plans. I've got eleven plans. Nine of them are elephants.|Wizard's study > Print shop
fixed|The machine workshop|yann: My cousin makes the machines. He's run out of room, because of the heron. It's a very large heron. He says you can take whatever isn't moving.|Aviary,Clock works,Painter's attic,Roller coaster,Crêpe stand,Print shop
race|The big kids|hugo: They're twelve. They said that I can't come in their fort, because I'm nine. I don't want to go in their fort! I want a better one, and I want them to have to ask me!|hugo:the big kids
rescue|The elephant leaned on it|hugo: It wasn't on purpose! Its foot got stuck. The driver said a word, and then he said that I didn't hear it. I did, though. I can spell it.|R Print shop,Painter's attic,Crêpe stand
side|The wet island|colette: It used to be an island, and then they filled in the river, and I don't think the river's been told. It's soft, my darlings, and there's a lady on the corner who says she'll be watching for repeats.
mark|The Elephant's Friend|hugo: I think that it's lonely, because there's only one. So can you make a building that looks at it? Aviary in it, and a wizard's study on the very top, and that'll be me. I'll wave.|+Aviary;Wizard's study ! => hugo: It waved back! It put its trunk up! The driver said it wasn't him! He said it twice!

= bordeaux | .35 | p2 | 0 | 0 | rows | green
tall|Notes of oak|petit: They taste the wine here, and then they spit it out. I didn't know that you were supposed to spit it out. I've had a wonderful morning. How tall would you like it?
order|Lunch is a serious matter|petit: I'd like a fancy restaurant, and I'd like a perfume shop somewhere above it. They told me that it's all in the nose. I've been smelling things ever since. You smell of crane.|Perfume shop > Fancy restaurant
calm|The blindfold tasting|fournier: There are twelve of us, and we've each got a blindfold on, and nobody's spoken for an hour. If anybody drops anything, they'll write it down as "a hint of thunder."
fixed|The wine merchant's cellar|petit: He was going to retire, and he wanted to sell it all, and then he had a taste, and now he's keeping the wine. It's just the rest of it that's for sale.|Cheese cellar,Hat maker,Painter's attic,Cinema,Fancy restaurant,Greenhouse
race|The beer people|petit: Somebody's opened a brewery. In Bordeaux! The whole town's stopped speaking to each other about it. They're building a tasting tower. I've never heard a silence like it.|petit:the brewery
rescue|One glass too many|petit: I said to the builder, a little to the left. And he said, hic.|L Fancy restaurant,Hat maker,Painter's attic
side|On the mirror of water|fournier: There's a square here that's covered in two centimeters of water, and everything's reflected in it. So they'll see your mistakes twice. I've brought a chair.
mark|The Quiet Table|fournier: I've eaten in nine thousand restaurants, and every one of them wanted something from me. I'd like one that doesn't. Fancy restaurant, with one table, and an aviary on the very top. Tell nobody.|+Fancy restaurant;Aviary ! => fournier: I had an egg. It was just an egg. I sat there until it got dark. I won't be writing about it.

= biarritz | .35 | p2 4,.9 | 0 | 0 | cove | green
@ solene Solène|#f2cdb0|#c4653f|#8fb58a|long
tall|Sea air|solene: I make perfume, and I've come here to catch the smell of the sea. I've got it in a jar, but it keeps turning into fish. I need to go up higher, where it's cleaner.
order|The nose|solene: My nose is insured, did you know that? I'd like a perfume shop, and a family flat right on top of it. And please, nobody fry anything on a Tuesday. Tuesday's when I do the roses.|Family flat ^ Perfume shop
calm|The jar|solene: There are three hundred flowers in that one drop. It took me since April. I'm going to carry it across the room now. If I trip, this town will smell of violets until we're all dead.
race|The surf school|yann: They let children stand on a plank in the sea and fall off it, and they charge money for that. I've been falling off things for free all my life. They're after the same bit of beach as us.|yann:the surf school
fixed|The empress's summer house|solene: An empress used to spend her summers here. They've opened up her trunks, and there's a note in every one that says, "Not good enough." I think that we'd have got along.|Perfume shop,Ballroom,Hat maker,Flower shop,Studio flat,Crêpe stand
rescue|The big wave|yann: The waves here come all the way from Canada. They've had a long time to think about it. That one thought about it, and it went in through the front door.|R Studio flat,Perfume shop,Flower shop
side|The rock with the bridge|yann: There's a little iron bridge out to a rock, and you get soaked on the way there, and you get soaked on the way back. There's a lady who comes every day to see if we've repeated ourselves. She brings a towel.
mark|The Blue Bottle|solene: I want to make the smell of a whole holiday. Sun, and salt, and someone you love shouting that the water's fine. Flower shop in there, and a perfume shop on the very top.|+Flower shop;Perfume shop ! => solene: I've done it! I gave it to an old man to smell. He closed his eyes, and he said a girl's name. I've called it that.

= toulouse | .36 | p2 | 0 | 0 | plaza | south
@ aicha Aïcha|#b97a50|#1f1a1f|#d0485a|bun
@ jeanluc Jean-Luc|#dca57c|#4a3a30|#f0c83a|cap
tall|The pink city|aicha: I design clothes. I was going to do everything in black this year, and then I saw this place at sunset. The whole city's pink! I've thrown out the black. So let's go, let's be bold.
order|Dressed for dinner|aicha: I need a fashion studio, and it needs to be somewhere above a ballroom. They come down my stairs in something wonderful, and they're already at the party.|Fashion studio > Ballroom
calm|The fitting|aicha: The bride's standing on the stool, and I've got forty pins in my mouth. I can't talk. I wrote this down earlier. If she jumps, I'll swallow the lot.
race|The plane factory|jeanluc: I'm Jean-Luc! I'm cycling around the whole country! They build the biggest airplanes in the world here, and they say they'll have a tower up by lunch. I've got two wheels and a banana. Let's do it!|jeanluc:the plane factory
fixed|The costume trunk|aicha: I made the costumes for a play that closed after one night. Everybody hated it except for the buttons. They've given me the theater's whole basement to say sorry.|Fashion studio,Painter's attic,Haunted hotel,Flower shop,Ballroom,Crêpe stand
rescue|Too much on one side|aicha: It's all sleeve. That's the problem, darling, it's got no balance. You can't put everything into one sleeve. I learned that on my mother.|L Tailor,Crêpe stand,Studio flat
side|Under the plane trees|fournier: I see that the girl who does the clothes has found you. She's good. I've never told her so. This lot's between two restaurants who aren't speaking, and they'll both be counting.
mark|The Pink Tower|aicha: My mother sewed other people's dresses for forty years, in a room with no window. I want it to have all the windows. Ballroom in it, and a fashion studio on the very top, and the best chair's for her.|+Ballroom;Fashion studio ! => aicha: She sat down in the chair, and she looked out, and she said, it's very pink. And then she took out her needle, and she fixed my hem.

= carcassonne | .36 | p2 | 0 | 0 | chateau | south
tall|Two walls and fifty-two towers|hugo: It's a real castle! It's got fifty-two towers! I've been up nineteen of them, and then my grandma said that it was lunch. Let's make it fifty-three!
order|The pig that saved the city|petit: The story goes that they were under siege, and they'd got nothing left, and so a lady threw a fat pig off the wall. The army thought, they must have plenty! And they went home. So, a cheese cellar right on top of a wizard's study. I want to be that clever.|Cheese cellar ^ Wizard's study
calm|The jousting|hugo: They're about to run at each other on horses! With sticks! The horse is called Gérard. He gets scared if you drop things, and then he sits down.
fixed|The armory|hugo: The man said I could have anything I could lift. I couldn't lift any of it. So then I asked him if YOU could have anything that you could lift.|Wizard's study,Clock works,Dragon's nest,Crêpe stand,Arcade,Aviary
race|The other side of the wall|hugo: There's an inside wall and an outside wall, and there are some kids on the outside one. They've got a flag. We haven't got a flag! I'm using my sweater. I'm freezing! Hurry up!|hugo:the outside wall kids
rescue|They took the good stones|jeanluc: People kept taking the stones from the bottom to build their own houses. For three hundred years! It's a lovely town. It's just that it's all made out of this.|R Wizard's study,Crêpe stand,Tailor
side|Between the two walls|petit: There's a strip of grass between the walls, and for eight hundred years nobody's been allowed to put so much as a picnic on it. They've said yes to you. They've said it through their teeth.
mark|The Fifty-Third Tower|hugo: This one's mine. I'm going to be the king of it, but a nice one. Dragon's nest in it, and a wizard's study on the very top. And everybody's allowed in, even the big kids, but they've got to say please.|+Dragon's nest;Wizard's study ! => hugo: They said please! All of them did! Even the one who's twelve and a half!

= montpellier | .37 | p2 | 0 | 0 | aqueduct | south
@ mamadou Mamadou|#5d3a28|#1a1a1f|#f0dfb8|bald
tall|The sweetest man in France|mamadou: I make pastry. I make it very, very small. My whole life is about one millimeter of chocolate. So when my wife said, think bigger, I thought of you.
order|Cake over coffee|mamadou: A coffee roaster, and a dance studio right on top of it. You drink the coffee, you eat my cake, and then you can go upstairs and say sorry to your body.|Dance studio ^ Coffee roaster
calm|The sugar swan|mamadou: I've made a swan out of sugar. She's got four hundred feathers, and they're each as thin as your eyelid. I'm about to put the last one on. Don't even think anything heavy.
race|The frozen cake factory|mamadou: They make nine thousand cakes an hour, and they all taste of the box. They told me that nobody can tell the difference. My daughter's six, and she could tell. She cried.|mamadou:the cake factory
fixed|The medical school's attic|mamadou: It's the oldest medical school in the world that's still open. They've cleaned out the attic, and I only went up for a cake stand. I got the cake stand. I also got a skeleton, and he can stay there.|Dentist,Coffee roaster,Painter's attic,Beehives,Dance studio,Bakery
rescue|A soft center|mamadou: You see what he's done? It's hard on the outside, and it's still runny in the middle. In my kitchen we'd call that a success. For a building, it's not so good.|L Bakery,Dentist,Painter's attic
side|Under the aqueduct|jeanluc: I've cycled up here four times because I keep forgetting my water. It's an aqueduct! That's the joke. There are old men playing bowls underneath it, and they've each got a view on what goes next.
mark|The Layer Cake|mamadou: I want it to be like the best cake. Every layer's different, and you don't understand it until you've had all of them at once. Bakery in there, and a flower shop on the very top, like a cherry.|+Bakery;Flower shop ! => mamadou: I made one of it out of sugar, this high, every floor. My daughter ate the lobby. She says that it's the best building she's ever had.

= marseille | .38 | p2 3,1 | 0 | 0 | harbor | south
tall|The whole world's for lunch|aicha: My grandparents got off the boat right there, with one suitcase. This city's loud, and it's hot, and it's the best place on earth, and if you disagree, somebody will come and discuss it with you.
order|The soup|mamadou: You can't just make the fish soup here. There's a law about it. They wrote it down, with signatures! Fancy restaurant, please, and a whale tank somewhere under it. He's just there to inspire us.|Fancy restaurant > Whale tank
calm|The card game|aicha: Those four men have been playing cards since 1981. The one in the hat's about to win for the first time. He doesn't know that we can see his hand. Don't. Say. Anything.
fixed|Old harbor, new owner|aicha: A man at the harbor owed my grandfather a favor. Nobody knows what for. It's taken him fifty years, and it came on nine trucks.|Fashion studio,Whale tank,Crêpe stand,Dance studio,Studio flat,Noodle bar
race|The football fans|aicha: They're building a tower to sing from. There are four thousand of them, and there's one song. It's very good, actually. I've started singing it. We've still got to win.|aicha:the football fans
rescue|The sardine|yann: They've got a story here about a sardine so big that it blocked up the harbor. I said, that's impossible. And the man looked at me, and he pointed at that house.|R Crêpe stand,Studio flat,Whale tank
side|The white cliffs|yann: It's nothing but white rock and blue water, and you can only get there by boat. They've got a wind here that's got its own name. They say that it makes people pick fights. I said, no, it doesn't! And then I said sorry.
mark|The Suitcase House|aicha: I want a house for everybody who ever got off a boat with one suitcase. Family flat in it, and a fancy restaurant on the very top, where we put all the tables together.|+Family flat;Fancy restaurant ! => aicha: My grandfather's suitcase is in the lobby, in a glass box. It's tiny. I never knew that it was so tiny.

= nice | .38 | p2 | 0 | 0 | deco | tropic
tall|A very blue day|bastien: I came south for the blue. I've used up all of my blue. I've been to the shop, and they've used up all of theirs. I might have to go up and get some from the sky.
order|Breakfast in the sun|solene: I come down for the jasmine. You've got to pick it before the sun's up. Perfume shop, and a juice stand somewhere above it. By seven in the morning I've done a day's work, and I'd kill for an orange.|Juice stand > Perfume shop
calm|Sunbathing|bastien: I've been painting that gentleman on the beach for two hours. He's not a model. He doesn't know. He's just asleep. But he's got wonderful knees, and if he rolls over, it's ruined.
fixed|The film star's villa|fournier: She was the most beautiful woman in the world, and she never threw away a hat. She's ninety now, and she's moving somewhere with fewer stairs. She told me to burn it all. I said that I'd lost my matches.|Hat maker,Cinema,Perfume shop,Juice stand,Penthouse,Aviary
race|The yacht people|bastien: The man's got a yacht, and the yacht's got a smaller yacht inside it. He said he'd like a tower "about so big," and he held his hand out over the edge of the deck. I haven't even got a boat on a picture. I ran out of blue.|bastien:the man with the yacht
rescue|The flower parade|solene: They throw flowers at each other here, in February, tons of them. They had to keep them somewhere the night before, and they kept them all at one end.|L Juice stand,Perfume shop,Flower shop
side|The hill with the view|fournier: Everyone who has ever held a brush has stood on this hill and painted that bay. It's been painted enough. They want it finished quickly, and they want it finished well, and they're all behind you with an easel.
mark|The Color Blue|bastien: I've got one idea left. It's a building with the sea at the bottom, and the sky at the top, and you go up through every blue there is. Whale tank in it, and a painter's attic on the very top.|+Whale tank;Painter's attic ! => bastien: I found it. It was on the eleventh floor, at about ten past six. I didn't even paint it. I just stood in it.

= ajaccio | .39 | p2 2,.9 | 0 | 0 | cove | tropic
@ odile Tante Odile|#e6b48c|#d9d4cc|#2a2a33|bun
tall|The island doesn't hurry|odile: Sit down. You'll have a coffee. Then you'll have another one. Then perhaps we'll talk about a building. I'm eighty-eight, and I've never once been late, because I've never once said when.
calm|The siesta|odile: It's two o'clock. You don't build at two o'clock. What's that? You do? Then you'll do it so quietly that my chickens don't know about it.
order|My kitchen's my kitchen|odile: Grandma's parlor, right on top of a cheese cellar. We've got a cheese here that moves by itself. I like it underneath me, where I can hear what it's up to.|Grandma's parlor ^ Cheese cellar
race|The cousin on the other side of the mountain|odile: There's a cousin. We don't talk about it. It was about a goat, and it was in 1951. He's building. So now we're building. That's all that you need to know.|odile:the cousin
fixed|My mother's house|odile: It's been shut up since she died. I'm the only one who's got the key. You can take what's in it, and you'll take care of it, and you'll come back on Sunday and tell me where you put it.|Grandma's parlor,Weaving studio,Beehives,Cheese cellar,Hat maker,Wizard's study
rescue|The goat|odile: That's his house. The cousin's. I didn't do anything to it. I'm just saying that God sees a goat thief, and God took his time.|R Cheese cellar,Studio flat,Hat maker
side|The red rocks|yann: The whole coast's red, and it goes straight down. I took the boat past it. There's an old fella at the top with a shotgun and a cup of coffee. He says we can build, but he doesn't want to see the same thing twice.
mark|The Sunday Table|odile: I'm too old for a feud. I want a long table, and I want him to sit at the other end of it, and I want him to say sorry about the goat. Family flat in it, and grandma's parlor on the very top. They'll just have to put something between them.|+Family flat;Grandma's parlor ! => odile: He brought a goat. He didn't say anything. He just tied it to my chair and sat down. So I gave him the big potato.

= lyon | .4 | p2 | 0 | 0 | bridges | green
tall|The stomach of France|mamadou: This is where you come to eat. I trained here. My teacher never told me that anything was good. Once, he said, "Hm." I called my mother. We celebrated.
order|Silk and butter|aicha: They've made silk in this city for five hundred years, and they've made lunch for even longer. I want a fashion studio, and a fancy restaurant right underneath it, with very, very good napkins.|Fashion studio ^ Fancy restaurant
calm|The judges are eating|mamadou: It's the biggest pastry competition in the world, and they've got my spoon in their mouths right now. All eleven of them. Nobody's chewing. Why's nobody chewing?
race|My teacher|mamadou: He's eighty now. He heard I was in town, and he's come out of retirement to beat me. He didn't say hello. He looked at my shoes. I've never wanted to win anything so badly, and I've never wanted to lose so badly.|mamadou:his old teacher
fixed|The puppet theater|hugo: There's a puppet here who hits policemen with a stick! He's two hundred years old, and my grandma laughed so much that she had to sit on the floor. They gave me his whole house!|Painter's attic,Arcade,Print shop,Crêpe stand,Haunted hotel,Greenhouse
rescue|The secret passages|hugo: There are secret tunnels that go through everybody's houses! You go in one door and you come out on a different street! I think that somebody made one too many in this one.|L Print shop,Painter's attic,Crêpe stand
side|Where two rivers meet|fournier: One of the rivers is quick, and the other's slow, and the food's better here than in Paris. If you repeat that, I'll say that you made it up. Now, hurry. I've got a table at eight.
mark|The Festival of Lights|mamadou: Once a year, everybody here puts a candle in their window, and the whole city glows. I'd like one window to start it off. Fancy restaurant in it, and a clock works on the very top, all lit up.|+Fancy restaurant;Clock works ! => mamadou: He came up, and he tried the cake, and he looked out at all of the candles. And he said, "Good." Just like that. "Good." I've had to sit down on the stairs.

= annecy | .41 | p2 4,1.1 | 0 | 0 | peaks | snow
@ roux Madame Roux|#e6b48c|#8a5a3c|#c8453a|short
tall|Clip yourself in|roux: I'm a mountain guide. I've been up that one four hundred times, and I've come down it four hundred times. The second number's the important one. Do up your helmet. Good. How high?
order|After the climb|roux: You come down, and you eat melted cheese until you can't feel your legs. That's the rule. Cheese cellar, and a log cabin somewhere above it. You have to earn the stairs.|Log cabin > Cheese cellar
calm|The ibex|roux: See him, on the cliff? He's standing on a ledge the width of your hand, and he's having a nap. If he can do that, you can put down a floor without making a fuss.
race|The ski lift company|roux: They want to put a lift up my mountain, so that people can go up in their slippers. I don't like to lose my temper. I lost it once, on the north face, and it took me two days to find it.|roux:the ski lift company
fixed|The mountain hut's closing|roux: It was going to slide off in the spring, so we've carried everything down. On our backs. I had the bowling alley. I don't want to talk about it.|Bowling alley,Log cabin,Cheese cellar,Aviary,Clock works,Wizard's study
rescue|Spring snow|jeanluc: I slept in there last night, after the climb. I put my banana on the table, and it rolled off. Every time! I was so tired that I did it for an hour.|R Log cabin,Cheese cellar,Clock works
side|The high pass|jeanluc: It's the hardest climb on the whole tour! Twenty-one bends, and there's a tiny flat bit at number nineteen, where I was sick. It's a beautiful spot. I'd love for there to be something there.
mark|The Refuge|roux: When the weather turns, you want a light, and a door that isn't locked. I've needed one, and there wasn't one there. Log cabin in it, and an aviary on the very top. The birds always know first.|+Log cabin;Aviary ! => roux: Six people last night, and a dog. None of them would have made it down. They'll never know how close it was. I made them soup, and I didn't tell them.

= dijon | .42 | p1 | 0 | 0 | rows | green
tall|Mustard|colette: I've followed that mustard man home, my darlings. This is where he lives! The whole town does it! And I had some, on a bit of cheese, and I've got to tell you something terrible. It was perfect. // dolores: They're fussier here. They'll only let one go by.
order|A change of heart|colette: So I'd like a cheese cellar, and a painter's attic somewhere under it. He paints, you know, the mustard man. Little birds. He showed me. I said that they were all right.|Cheese cellar > Painter's attic
calm|The owl|petit: There's a little stone owl on the corner of the church. You touch it with your left hand, and you make a wish. I can't reach. There's a boy lifting me up. Please, not now.
race|Two snail farmers|petit: They've each got forty thousand snails, and neither of them will say who's ahead. They're both building a snail house. I did tell them that the snails have got one.|petit:the other snail farmer
fixed|The duke's kitchen|colette: There was a duke, and he had six chimneys in his kitchen, and he had an ox in each one. They don't need it anymore. They've got a microwave.|Cheese cellar,Painter's attic,Ballroom,Fashion studio,Bakery,Greenhouse,Haunted hotel
rescue|He built it for two|colette: It's his. It's the mustard man's. He started on a house for two people, and then he got shy, and he stopped. All the weight's on the one side. Well, of course it is.|L Painter's attic,Cheese cellar,Tailor
side|In the vineyard|fournier: There's a wall around these vines, and there's a monk who looks after it, and his vow of silence finished on Monday. He's got forty years of opinions to get through. You're first.
mark|Cheese and Mustard|colette: It's for the both of us, if he'll ask me. He won't ask me. So I'm asking him. Cheese cellar in it, that's mine, and a flower shop on the very top, and that's for the day. // dolores: Oh, Colette.|+Cheese cellar;Flower shop ! => colette: He said yes! He said it so quietly that I made him say it again! And then I told the whole train.

= strasbourg | .43 | p1 | 0 | .1 | gothic | green
tall|Almost Germany|jeanluc: That's it! I've cycled all the way around! Four thousand kilometers, and eleven punctures, and one goose! I can see Germany from here. They're waving at us. They're doing it in a very straight line.
order|The Christmas market|odile: I've never left my island before. They told me that there'd be snow, and there is, and it's ridiculous. I want a bakery, for the gingerbread, and grandma's parlor somewhere above it, for me. I'm staying until it stops.|Grandma's parlor > Bakery
calm|The great clock|petit: At half past twelve, the little figures all come out, and a mechanical rooster crows. He's done it since 1574. He's taking a breath now. He's only got the one lung.
fixed|Everybody's came at once|solene: We've each sent you something to remember us by. Mine's the perfume shop. That one's from Mamadou, so eat it first. The goat's from Tante Odile. She says that you'll know why.|Perfume shop,Painter's attic,Crêpe stand,Ballroom,Fashion studio,Cheese cellar,Aviary
race|Mercer opens a bakery|mercer: I've got one loaf of bread, and I've charged eleven people to look at it. // fournier: I've tasted it. I didn't know that a man could be that wrong about flour. Beat him, please. I've never asked for anything.|mercer
rescue|The storks|roux: They build their nests on the chimneys here, and the nests weigh half a ton. It's good luck. It's very good luck, if you're the house next door.|R Bakery,Tailor,Crêpe stand
side|A shoe away from Germany|aicha: You could throw a shoe and hit Germany. I know, because I did. They've sent it back, and it's been polished. Both sides are going to be looking at this one, so make me proud.
mark|The Last Review|fournier: They've asked me for one more review before I retire. So I'd like a fancy restaurant, and a ballroom somewhere above it, and everybody I've ever been rude to. I've made a list. It's long. We'll need the ballroom.|Ballroom > Fancy restaurant => fournier: They all came. All four hundred of them. So here it is, and you may quote me: I loved it. // dolores: She wrote it on a napkin. I've got it in my wallet. That's seven countries. We're off to Barcelona, and they've told us to bring earplugs.
`, es: `
= barcelona | .31 | h3 | 0 | 0 | rows | green
@ nuria Núria|#dca57c|#3a2a24|#3fa0a0|bun
@ quim Quim|#c98f66|#1a1a1f|#c8453a|curly
tall|The street party|nuria: I'm an architect! I don't like straight lines, so you and I are going to get along. There's a festival on nearly all the time here, and when there is, people go mad for one thing. Give them that, and they'll count it twice. // dolores: So save a good heavy one for the party.
order|Broken plates|nuria: I cover everything in broken tiles. I used to buy them, and now my neighbors just throw their plates at me. I want a painter's studio, well, a tailor will do, and a print shop somewhere above it.|Print shop > Tailor
calm|The human tower|quim: We climb on each other's shoulders, nine people high, and my little sister goes on the top. She's five. She's up there now. She waves, and then we all come down. Please wait for the wave.
race|Another sort of tower|quim: Our team builds people, and that team across the square builds people too. Somebody said, could you do it with floors? So nobody's talking about anything else. I'm at the bottom. I'm always at the bottom.|quim:the other team
fixed|Mosaic leftovers|nuria: I said that I'd do one bench. That was eleven years ago. I need the workshop back, and all this has got to live somewhere, and no, I don't know what the whale's for either.|Guitar shop,Whale tank,Churro stand,Tailor,Dance studio,Orange courtyard
rescue|A very free spirit|nuria: I love it. I love the way it leans, like it's listening to somebody. But the lady on the third floor has to sleep in the bath, so, all right.|L Churro stand,Tailor,Print shop
side|The lot on the big corner|quim: It's right where the parade turns around. There's a festival on it every second day. My uncle says you've got to throw everything at it. He's got a tuba.
mark|Still Not Finished|nuria: There's a church here that they've been building for more than a hundred and forty years. I'd like to do one in a week, and then go and wave at them. Orange courtyard in it, and a greenhouse on the very top.|+Orange courtyard;Greenhouse ! => nuria: The builders from the church came over to have a look. They were very nice about it. They asked us how we got the permits.

= palma | .32 | h3 | 0 | 0 | cove | tropic
@ beatriz Doña Beatriz|#f0c6a2|#d9d0c4|#6b3a6a|bun
tall|My island, darling|beatriz: I'm the Duchess of somewhere or other. I've got eleven titles, and I can never remember which one's for letters. I've come to the island to be left alone, and I've invited two hundred people.
order|The almond blossom|beatriz: My doctor says that I need fresh air, and my doctor's very handsome. An orange courtyard, please, and a fancy restaurant right on top of it. I'll take the air, and then I'll take lunch.|Fancy restaurant ^ Orange courtyard
calm|The sleeping donkey|beatriz: That's Alfonso. He's a donkey, and he's technically a count. He was given the title in 1788, well, his family was. He's having his nap. One doesn't wake a count.
race|The pop star's villa|beatriz: Some young man who sings has bought the cliff next to mine. He's got a slide that goes from his bed to his pool. I've never wanted anything so much in my life. Faster, please.|beatriz:the pop star
rescue|Built by a pirate|quim: I came for the swimming! This was a pirate's house, hundreds of years ago. I think that he only ever used the one leg. It explains the floor.|R Churro stand,Fan maker,Cave pool
fixed|The duchess's hatboxes|beatriz: I had them sent over from the mainland, and it seems they sent everything. I've no idea where I got a bowling alley. It may have been a wedding present. I've had four of those.|Hat maker,Fan maker,Bowling alley,Ballroom,Cat hotel,Greenhouse
side|The smugglers' cove|nuria: You go down two hundred steps cut in the rock, and there's a beach the size of a towel. They have a party on it every night. I designed them a parasol. It blew away to Algeria.
mark|The House of Eleven Doors|beatriz: One door for each title, darling. Cat hotel in there, because they're the only ones who treat me normally, and a penthouse on the very top. And a slide. I'll do the slide myself.|+Cat hotel;Penthouse ! => beatriz: I went down it four times before breakfast. Alfonso watched. I've made him a duke.

= valencia | .32 | h3 | 0 | 0 | deco | tropic
@ ramon Ramón|#c98f66|#2a2426|#e8a03a|short
@ carmela Carmela|#b97a50|#2a1a1a|#4a4a5a|long
tall|Everything burns tonight|carmela: I make fireworks! Every March we build giant puppets, as big as a house, and it takes us all year, and then on the last night we set fire to the lot! It's the best day of my life, and it's every year! You're not one of those, are you? No. Good. Yours stays up.
order|The real recipe|ramon: There's no chorizo in a paella. Say it with me. Who told you chorizo? I'd like a paella kitchen, and an orange courtyard somewhere above it, and if I see a pea, I'm going home.|Orange courtyard > Paella kitchen
calm|The last fuse|carmela: There are four hundred kilos of gunpowder behind that fence, and I'm just tying the last knot. I've still got all ten fingers. My dad had nine and a half. He used to say that the half was for luck.
race|Lunch for a thousand|ramon: There's a man over there with a pan that's six meters across. He's very proud of it. I asked what he puts in it, and he couldn't look me in the eye. It's the chorizo. I know it's the chorizo.|ramon:the man with the big pan
fixed|Saved from the fire|carmela: Every year they vote, and one thing gets saved. This year they couldn't decide, and it got a bit emotional, and then they'd saved everything. So now we've got nowhere to put it.|Paella kitchen,Guitar shop,Fan maker,Flamenco stage,Orange courtyard,Haunted hotel
rescue|A little bit singed|carmela: It was only the one corner. It was only the one rocket. It went up, and then it thought about it, and then it came back. They do that sometimes, when they miss you.|L Churro stand,Guitar shop,Fan maker
side|In the rice fields|ramon: It's water as far as you can see, and then the sun goes down, and it's all gold. There's a festival for the rice, and there's a festival for the ducks. The ducks don't know that it's really about the rice.
mark|The Sunday Pan|ramon: On Sunday you cook for your family, outside, on orange wood, and nobody's allowed to help you, and everybody tells you what you're doing wrong. I want a place for that. Orange courtyard, and a paella kitchen on the very top.|+Orange courtyard;Paella kitchen ! => ramon: My mother-in-law had some. She put down her fork. She said, "It wants salt." In thirty years, that's the closest she's ever come.

= alicante | .33 | h3 | 0 | 0 | fort | tropic
@ pilar Abuela Pilar|#dca57c|#e6e0da|#2a2a33|bun
tall|Bonfires on the beach|pilar: I'm eighty-six, and I jumped over the bonfire last year. Just a small one. It brings you luck. My grandson nearly fainted. Build it tall, child, I want to see the fires from both ends of the beach.
order|Something for the heat|pilar: I've had the same fan since my wedding. I've worn out the husband, and I've still got the fan. I want a fan maker, with a juice stand right on top of it. That's all a person needs in August.|Juice stand ^ Fan maker
calm|The nougat|pilar: It's honey and almonds and egg white, and you've got to stir it for three hours, and you can't stop. My arm's been gone since noon. Don't make me laugh.
race|The ice cream brothers|pilar: There are two brothers, and they fell out over the pistachio. Now one's on that side of the street and one's on this side. I eat at both. I'm helping this one today, because it's his birthday.|pilar:the other brother
rescue|The castle's too heavy|carmela: I did the fireworks off the castle, and I think that I may have woken something up. It was a very big finish. I'm so sorry. Wasn't it good, though?|R Juice stand,Fan maker,Student digs
fixed|The closing-down sale|pilar: Conchi's closing the shop after sixty years. I went in to say goodbye, and I came out with this. I've been crying, and I've been bargaining. You can do both.|Fan maker,Guitar shop,Bakery,Aviary,Arcade,Churro stand
side|The island with the cats|pilar: There's a tiny island with nobody on it in the winter, except for forty cats and a man named Paco. They have a festival in July. The cats hate it. Paco hates it. Everybody goes.
mark|The Cool House|pilar: I want one place on this coast where it's cool at four in the afternoon, with good chairs, and nobody plays a radio. Fan maker in it, and grandma's parlor on the very top, in the breeze.|+Fan maker;Grandma's parlor ! => pilar: I had my nap in it. I slept for so long that they sent somebody up to check. I opened one eye, and I frightened him half to death.

= murcia | .34 | h3 | 0 | 0 | plaza | desert
@ marisa Marisa|#c98f66|#6b4a30|#e8943a|cap
tall|The garden of Europe|marisa: I've got nine thousand lemon trees, and I know most of them. You're standing next to Antonio. He had a bad year, but he's coming back. So, how high? I want to see where I left my tractor.
order|The funeral of the sardine|quim: So they have a funeral, for a sardine. With a parade! Everybody cries, and then they throw toys at you. I got hit by a football. I want a dance studio, with a churro stand somewhere under it. You need something to eat after a funeral.|Dance studio > Churro stand
calm|The bees are in|marisa: The blossom's out for ten days, and the bees have got nine thousand trees to get around. They're working so hard. If you drop something, they'll stop to see what it was, and I'll lose the limes.
race|Plastic lemons|marisa: There's a company that puts lemon flavor in a little plastic lemon. I squeezed it, and I've never been so sad. They're building an office. Let's put ours in front of it.|marisa:the plastic lemon people
fixed|The harvest festival|marisa: When the picking's done, we have a big dinner in the field, and everybody brings a chair. This year they brought a lot more than chairs. I think that word's gotten around about you.|Orange courtyard,Juice stand,Flamenco stage,Guitar shop,Beehives,Churro stand
rescue|The tractor|marisa: I found the tractor.|L Churro stand,Guitar shop,Juice stand
side|The dry riverbed|marisa: It hasn't had water in it since my grandmother was a girl. They hold the spring festival in it. Every year someone says, wouldn't it be funny if it rained? And nobody laughs.
mark|The Lemon House|marisa: I want to plant one on every floor, and see who does best. Orange courtyard in it, don't tell the lemons, and a greenhouse on the very top. Antonio can have the penthouse. He's earned it.|+Orange courtyard;Greenhouse ! => marisa: Eleven lemons! Antonio! He's never done more than six! I've taken him a chair, and I've sat with him all evening.

= granada | .34 | h3 | 0 | 0 | mission | south
@ lola Lola|#b97a50|#1a1a1f|#c8303a|bun
@ manolo Manolo|#c98f66|#a8a29c|#7a5a3c|short
tall|The palace on the hill|lola: You'll hear me before you see me. I dance. I've broken eleven floors with these heels. So when I say that I want a strong building, I want you to look at my shoes, and take it seriously.
calm|One string|manolo: I make guitars. This one's taken me a year, and I'm putting the last string on. You tighten it, and you tighten it, and there's a moment when it either sings or it takes your eye out. We're at that moment.
order|Heels and strings|lola: Flamenco stage, and a guitar shop right underneath it. Manolo says that I'm too loud. I say that he's too slow. We've worked together for twenty-two years.|Flamenco stage ^ Guitar shop
race|The cave dancers|lola: They dance in the caves up there, and they've been doing it for two hundred years, and they've got a hundred copper pots on the ceiling. They say that I learned it from a video. A video! Get my shoes.|lola:the cave dancers
fixed|The guitar maker's attic|manolo: My wife says it's me or the attic. I've been married for forty years, so I've thought about it. You'd better take the attic.|Guitar shop,Flamenco stage,Painter's attic,Clock works,Fan maker,Orange courtyard
rescue|She practiced in there|manolo: I told her, do it in the middle of the room. But she likes the corner. She says that the corner answers back.|R Guitar shop,Churro stand,Tailor
side|Below the palace walls|nuria: I've come to look at the ceilings. They carved them like honeycomb, seven hundred years ago, and nobody can explain to me how they did it. There's one free lot underneath. They'll let you have it if you celebrate everything.
mark|The Last Dance|lola: My knees have got about two more years in them. I want to spend it somewhere that I can be as loud as I like. Guitar shop, and a flamenco stage on the very top, with a good thick floor.|+Guitar shop;Flamenco stage ! => lola: I danced until three. And the floor held! Manolo played. He looked up, and he said, "Not bad." And then he tuned a string that didn't need it.

= malaga | .35 | h3 | 0 | 0 | deco | tropic
@ javi Javi|#dca57c|#3a2a20|#5f9fd0|short
tall|School's finished|javi: School finished YESTERDAY. I've got ninety-one days. My list's got a hundred and four things on it, and number one says "go up something really high." So, come on!
order|Sardines on sticks|ramon: You put six sardines on a stick, and you stick it in the sand next to a fire in an old boat. That's the whole recipe. It's the best thing that I've ever eaten, and I'm furious. Give me a paella kitchen, and a studio flat right on top of it. I'm staying here until I understand it.|Studio flat ^ Paella kitchen
calm|Number fourteen|javi: Number fourteen's "hold your breath for a whole minute." I'm on forty-four. Don't make me laugh, don't make me jump, don't make me talk. Oh, no.
race|The hotel with the wave machine|javi: They've got a sea right there, and they've built a machine that makes waves. In a pool. Next to the sea! Number thirty-one on my list is "beat a grown-up at something."|javi:the hotel
fixed|My cousin's beach stuff|javi: She's turned sixteen, and she says that she doesn't want it anymore. Any of it! She's just going to sit on a towel now. I've got a lot of questions about being sixteen.|Arcade,Juice stand,Roller coaster,Churro stand,Guitar shop,Cave pool
rescue|The missing arm|nuria: The cathedral here has only got one tower. They ran out of money for the other one, so everyone calls her the lady with one arm. I've always loved her. But that house has tried to copy her, and it's a house.|L Churro stand,Juice stand,Studio flat
side|The fairground|pilar: For one week in August, nobody sleeps. They've got a hundred and sixty tents, and every tent's got a band, and my grandson says I've got to be home by two. I said, two on which day?
mark|Number One Hundred and Four|javi: It's the last thing on the list. It says "make a place for everybody to do theirs." My teacher cried when I read it out. Arcade in it, and a roller coaster on the very top!|+Arcade;Roller coaster ! => javi: I did it, I did all of them! And there's still fifty-two days left! What am I supposed to do now?

= cadiz | .35 | h3 4,1 | 0 | 0 | fort | tropic
tall|The oldest city of all|manolo: This city's three thousand years old, and it's got the sea on every side, and it's got the wind. There's one wind that makes you sad and another one that makes you crazy. I can't tell yet which one this is.
calm|The joke contest|quim: At carnival here, everybody writes funny songs about the mayor. They practice all year! They're about to do the last line, and the mayor's in the front row, and he hasn't smiled yet. Shh!
order|Fried fish in a paper cone|pilar: You buy it on the corner, and you eat it on the wall, with your feet over the sea. Churro stand for afterward, and a guitar shop somewhere above it, so somebody's playing while I lick my fingers.|Guitar shop > Churro stand
race|The costume contest|quim: We're dressed as a building. They're also dressed as a building! We can't both be a building! The judge said, all right, then, build one.|quim:the other building
rescue|A crazy wind|manolo: So it's the crazy one. I was in there mending a guitar, and the door went, and then the chair went, and then I noticed that I was sitting against the wall, and the wall was the floor.|R Churro stand,Guitar shop,Bakery
fixed|The old theater|lola: They made it in the shape of a horseshoe, all red and gold, and I danced there when I was nineteen. It's being painted, so they've moved out the furniture. That's not furniture. That's a dragon.|Flamenco stage,Dragon's nest,Hat maker,Guitar shop,Churro stand,Fancy restaurant
side|The castle in the sea|javi: There's a castle, and you walk to it on a tiny road through the actual sea. And when there's a festival on, they light the whole road with candles. My mom said I could come if I didn't fall in. I've fallen in.
mark|The Laughing House|quim: I want everybody to come out of it happier than they went in. Churro stand for when you're sad, and a dance studio on the very top for when you're not. And the mayor's got to come.|+Churro stand;Dance studio ! => quim: He laughed! The mayor laughed! He's got a really high laugh, like a dolphin, and that's why he never does it.

= seville | .36 | h2 | 0 | 0 | plaza | south
tall|The week of the fair|lola: We put up a thousand tents and a hundred thousand paper lanterns, and everybody wears their best dress, and the horses wear bells. You're going to have a party nearly every time you turn around. Keep up.
order|The bitter oranges|marisa: There are forty thousand orange trees in this city, and every orange is so bitter that it'll turn your face inside out. They send them to England, and the English put them on toast. Orange courtyard, please, and a family flat somewhere above it.|Family flat > Orange courtyard
race|The tapas bar next door|ramon: He says he invented tapas. Everybody in this city says they invented tapas. My uncle says so, and he was born in a taxi in Madrid. Let's settle it with something that we can measure.|ramon:the bar next door
calm|The procession|lola: They're carrying her through the streets, and she weighs two tons, and there are forty men underneath who can't see a thing. They do it by listening to one voice. So let them hear it.
fixed|The dressmaker's rush|lola: She's got sixty dresses to finish by tonight, and she can't move for ruffles. She said to get everything out that hasn't got a zip.|Fan maker,Flamenco stage,Orange courtyard,Tailor,Hat maker,Grandma's parlor
rescue|The barber|manolo: There's an opera about a barber from here. I lived above a real one. He sang from morning till night. He never hit one right note. I think it was the building trying to get away from him.|L Fan maker,Tailor,Churro stand
side|On the fairground|lola: They've given you one of the best spots in the whole fair, right next to the gate. It's a party all day, every day, and if you fall over, sixty thousand people are going to see it. I have. You just get up and bow.
mark|The Lantern|lola: At midnight on the first night they turn on all the lights at once. A hundred thousand of them! And everybody goes "ahh." I want to be up there when they do it. Orange courtyard, and a flamenco stage on the very top.|+Orange courtyard;Flamenco stage ! => lola: They let me push the button. Me! I did it with my heel.

= cordoba | .36 | h3 | 0 | 0 | bridges | south
tall|Flowerpots|pilar: In May, everybody here opens up their courtyard, and you go around and look at each other's flowers, and you say, how lovely! And then you go home and you water yours so hard that you nearly drown them.
order|A forest of stripes|nuria: There's a building here with eight hundred and fifty columns in it, and they're all striped, red and white. I walked in, and I forgot my own name. I want an orange courtyard right on top of a print shop. I've got so much to draw.|Orange courtyard ^ Print shop
calm|The judge of the courtyards|pilar: She's looking at my cousin's geraniums. She's got her glasses on. She's bending down. Oh, don't let there be a snail. Nobody breathe until she's turned the leaf over.
race|The neighbors' geraniums|pilar: Theirs are plastic! I touched one! They've won it three years running, with plastic geraniums! They're putting in another floor of them. I'm eighty-six, and I've never been so angry.|pilar:the plastic geraniums
fixed|The horse show|beatriz: I lent them my horses, and they danced. The horses, I mean. They've sent me home with all of this to say thank you. I did say that a card would've been enough.|Hat maker,Flamenco stage,Orange courtyard,Ballroom,Guitar shop,Bakery
rescue|Overwatered|pilar: That was my other cousin's. Six hundred flowerpots, on the one balcony. I said to her, Rosario, they've got roots, they don't need company.|R Print shop,Bakery,Fan maker
side|The hottest street in Spain|marisa: It was forty-six degrees here last July. I watched a pigeon walk across the road, because it was too tired to fly. They only hold the festival at night. I'd do the same, if I were you.
mark|The Open Courtyard|pilar: I want a courtyard that goes up instead of out, and the door's never shut, and there aren't any judges. Orange courtyard in it, and a flower shop on the very top. And I'm checking them for plastic.|+Orange courtyard;Flower shop ! => pilar: The neighbors came by. They'd brought a geranium. A real one. It was half dead, and they'd done it themselves. I've put it right by the door.

= toledo | .37 | h3 | 0 | 0 | chateau | desert
tall|Swords and marzipan|javi: They make real swords here! And they make tiny animals out of marzipan! It's the best city in the world! I've got four euros. I've been standing between the two shops for an hour.
order|The swordmaker's wife|javi: She does the swords. He does the marzipan! I got it the wrong way around, and she laughed so hard that she dropped a sword. A clock works for her, and a bakery somewhere above it for him.|Bakery > Clock works
calm|The sword goes in the water|manolo: She's got it out of the fire, and it's white. It goes into the water now, and if it's a good one, it sings. If it isn't, it cracks. She's been making them for thirty years, and she still closes her eyes.
race|The movie people|beatriz: They're filming a thing with knights. They asked to borrow my castle, and I said yes, and then they asked whether I could look "more like a duchess." I've never been so insulted. We're going to block their view.|beatriz:the movie people
fixed|The museum of everything|nuria: There are three religions and two thousand years in this city, and it's the size of a football field. They've run out of cupboards. That's how it was put to me. "Señora, we've run out of cupboards."|Clock works,Painter's attic,Wizard's study,Fan maker,Bakery,Meteorite museum
rescue|The narrow street|ramon: I got the van stuck in that street. I've got a very wide van, and a very wide pan. I was there for two days. People brought me soup. I think that I may have moved the house a little.|L Bakery,Fan maker,Clock works
side|On the river bend|manolo: The river goes nearly all the way around the city, like an arm around a girl. There's a bit of flat ground at the elbow. They dance there on the feast days. I did, once. I was much thinner.
mark|The Marzipan Castle|javi: I asked them both, and they're going to do it together! It's a castle with swords AND cake! Bakery in it, and a dragon's nest on the very top, because you can't have a castle without one!|+Bakery;Dragon's nest ! => javi: They made me a sword. Out of marzipan! I ate the handle. I'm saving the pointy bit.

= madrid | .37 | h3 | 0 | 0 | rows | green
tall|Nobody goes to bed|lola: It's three in the morning, and there's a traffic jam. Look at it! It's all families! They're going for hot chocolate! I've danced in forty cities, and this is the only one that outlasts me.
order|Chocolate at dawn|lola: After a long night, you need a churro stand, and you need a jazz club somewhere above it, so that it's all downhill. And the chocolate's got to be thick enough for the churro to stand up in it.|Jazz club > Churro stand
calm|The painting|nuria: There's a painting here of a little princess, and it's the best one in the world, and it's being moved for the first time in forty years. Six people are carrying it. One of them's got the hiccups.
race|The two football teams|javi: I can't say which one's mine, because my uncle likes the other one and he's driving me home. They both want the tallest clubhouse. I'm going to help, and I'm going to keep my jacket zipped up.|javi:his uncle's team
fixed|The flea market|pilar: It's every Sunday, and it goes on forever. I got separated from my grandson. I wasn't lost, I was browsing. He found me four hours later, and I'd bought him an aviary.|Aviary,Guitar shop,Fan maker,Churro stand,Painter's attic,Jazz club,Cinema
rescue|The roof party|lola: We were all at the one end, because that's where you could see the sunset. Three hundred of us. And when it went down, everybody clapped, and then it was us that went down.|R Churro stand,Guitar shop,Fan maker
side|Over the metro line|carmela: I've been asked to do the fireworks for the new year. It's twelve bells, and you've got to eat a grape on every one. I do them with one hand, and I press the button with the other. The ground shakes a bit, too. That's the train.
mark|The House That Never Sleeps|lola: I want a light on in every window, all night long, for everybody who can't sleep, or doesn't want to, or has just fallen in love. Churro stand in it, and a cinema on the very top.|+Churro stand;Cinema ! => lola: I went past it at five in the morning. All the windows were on. There was an old man in the cinema on his own, and he was laughing his head off.

= salamanca | .38 | h3 | 0 | 0 | plaza | desert
tall|Find the frog|okafor: I've come for a conference. There's a tiny stone frog carved on the front of the university, and if you find him, you'll pass your exams. I've been out here for two hours. I've got a doctorate. I can't find the frog.
calm|Found him|okafor: There! On the skull! No, don't point! There are forty students here, and they've all got to find him for themselves. I've gone very red, and I'm trying to look at a pigeon.
order|The student band|quim: There are these students who go around in black capes and sing under people's windows for money. I want to be one. They need student digs, and a guitar shop right on top of them, and somebody's got to teach me to wear a cape.|Guitar shop ^ Student digs
race|The law students|okafor: The law students and the medical students have disliked each other since 1218. I've agreed to help the medical ones. They brought me a chair.|okafor:the law students
fixed|Eight hundred years of lost property|okafor: I've found a shelf marked "to be returned," and it goes back to the year 1300. Somebody borrowed a fan maker. An entire one. I'd hate to see the fine.|Student digs,Fan maker,Print shop,Guitar shop,Wizard's study,Paella kitchen
rescue|The astronaut|nuria: Somebody carved an astronaut on the front of the cathedral. They were only meant to be fixing it. I think that's wonderful. I went to find the man who did it, and this is his house, and, well, he's better with astronauts.|L Student digs,Print shop,Fan maker
side|The old Roman bridge|beatriz: My great-great-grandfather was thrown off that bridge, and then the man who threw him married his sister. We still have lunch with them. There's a bit of ground at the far end. Do mind the cousins.
mark|The Frog's House|okafor: I think that he deserves somewhere better than a skull. Wizard's study in it, and an aviary on the very top. I know that he isn't a bird. I've looked, and you don't do frogs.|+Wizard's study;Aviary ! => okafor: They've carved one on the front of it, somewhere, and nobody will tell me where. I've changed my flight.

= santiago | .39 | h3 | 0 | 0 | plaza | green
@ xoan Xoán|#dca57c|#8a5a34|#7a8f5a|cap
tall|Eight hundred kilometers|xoan: I walked here. From France! Everybody does it. You follow the yellow arrows, and you think about your life, and your feet fall off. I got here this morning. I sat down in the square, and I can't get up. Build it right here. I'll watch.
order|A bed for the walkers|xoan: They come in at all hours, and they've only got two things on their mind. Student digs, for the beds, and a family flat right on top, for the lady who washes the socks. She's a saint. I mean it. I've smelled the socks.|Family flat ^ Student digs
calm|The giant incense burner|xoan: It's as big as me, and it takes eight men to swing it, and it goes right over your head, all the way up to the ceiling. It was for the smell. There'd be a thousand of us in there. I'm not offended.
race|The man on the bus|xoan: He did the whole thing on a bus! He's got the hat, and he's got the stick, and his shoes are clean! He's opening a hotel! I've got one good leg left, and I'm going to use it.|xoan:the man on the bus
rescue|Rain|xoan: It rains here three hundred days a year, and they say that it's art. That's what they say! "Here, the rain is art." Well, that's a very wet piece of art, and there's a family living in it.|R Student digs,Fan maker,Churro stand
fixed|Things people stopped carrying|xoan: You start off with a big bag. And then around day three, you begin to leave things on the wall. A book. A pan. I left a hat maker in a field near Burgos. I've never felt so light.|Hat maker,Student digs,Guitar shop,Print shop,Dentist,Bowling alley
side|The end of the world|xoan: Some people keep on walking, all the way to the sea. It's called the end of the world. You burn your socks, and you watch the sun go down. And then you remember that it's a long way back, and you've got no socks.
mark|Soup for Anyone|xoan: I thought that there'd be an answer when I got here. There wasn't. There was a nice man with a bowl of soup. So I want that. Family flat, and a fancy restaurant on the very top, and nobody pays if they've walked.|+Family flat;Fancy restaurant ! => xoan: A woman came in this morning, and she couldn't feel her feet, and she was crying. I gave her the soup. I said, I know. And I think that was the answer.

= gijon | .39 | h3 3,1 | 0 | 0 | harbor | green
@ iker Iker|#e6b48c|#3a2a20|#c8453a|short
tall|Green and gray|iker: I lift stones. That's the sport. There's a stone, and you lift it. I came over for the contest, and I've finished. I lifted them all. Have you got anything else? I don't mind what it is.
order|Cider from a height|iker: They pour the cider from up here, over their head, into a glass down there. If you don't spill, you aren't doing it right. A juice stand, please, and a bakery somewhere under it, to soak up the floor.|Juice stand > Bakery
calm|The bagpipes again|xoan: They've got bagpipes here as well! I thought that it was my knees. He's about to play one long note, and it's for his grandmother. Let's give him that.
race|The other stone lifter|iker: He lifted three hundred kilos. I lifted three hundred and one. He said that one of them was a sandwich. I didn't like that. So we're doing it with floors now.|iker:the other stone lifter
fixed|The boat that came to lunch|ramon: A whole fishing crew came in for lunch, and they'd got no money, so they paid me with the boat. I've got the boat. I don't know how to drive the boat. I've emptied it.|Paella kitchen,Whale tank,Fan maker,Juice stand,Clock works,Haunted hotel
rescue|I leaned on it|iker: I was tired. I only leaned on it for a minute. I've said sorry to everybody in the building. I went to each door. The little girl on the second floor gave me a cookie.|L Juice stand,Bakery,Fan maker
side|The cliff above the surf|iker: There's a big stone ring on the cliff, and if you stand in it, you can hear the sea breathing. I went in, and I cried a little. Don't tell the other stone lifter.
mark|Something Heavy|iker: Everybody always asks me to lift things. Nobody's ever asked me to put something up. I'd like that. A bakery in it, and a whale tank on the very top. I'll carry it up. I don't need the crane.|+Bakery;Whale tank ! => iker: I go and look at it before breakfast. I put my hand on it. It doesn't need lifting. It's the best thing I've ever not lifted.

= bilbao | .4 | h3 | 0 | 0 | bridges | green
tall|The metal flower|nuria: There's a museum here that looks like a ship crashed into a fish, and it's made of titanium, and it changed the whole city. Before that, it was all factories. That's what ONE good building can do. So, no pressure! Well, a bit of pressure.
calm|The flower dog|nuria: That's a puppy, and he's twelve meters high, and he's made out of thirty-eight thousand flowers. They're changing his ears today. If you shake the ground, he'll go bald.
order|Small food, big opinions|ramon: They put everything on a tiny piece of bread here, and they put a stick through it. I said, where's the rest of it? And then I ate one, and I had to go for a walk. Fancy restaurant, with a print shop right underneath. I'm writing a book.|Fancy restaurant ^ Print shop
race|The famous architect|nuria: He's got a turtleneck. He looked at my sketch, and he said "brave." BRAVE! Nobody's ever said that and meant it. He's building across the river. I'd like to be extremely brave at him.|nuria:the famous architect
fixed|The shipyard's canteen|iker: My uncle worked here for fifty years. He could lift a hundred and ten, and he only ever told one joke. They've closed the yard, and I've carried out everything that had his name on it. It was a lot. He wrote his name on everything.|Print shop,Bowling alley,Guitar shop,Bakery,Cinema,Churro stand
rescue|All curves|nuria: It was one of my students. She'd been to see the museum, and she got excited. I can't be cross with her. I did exactly the same thing when I was her age, only mine fell in a canal.|R Print shop,Churro stand,Guitar shop
side|The hanging bridge|iker: There's a bridge with a little room that hangs down from it on ropes, and it carries you over the river with your car. It's a hundred and thirty years old. I asked if I could hang from it. They said that I couldn't. They were very kind about it.
mark|The Second Flower|nuria: One building changed this city. I'd like to do the next one. A guitar shop in it, so that it hums, and a greenhouse on the very top, and there's not going to be a straight line in it anywhere.|+Guitar shop;Greenhouse ! => nuria: He came over and looked at it for a long time, in his turtleneck. And then he said, "I wish I'd done that." And he wasn't even being brave.

= sansebastian | .41 | h3 3,1 | 0 | 0 | cove | green
tall|The queen's beach|beatriz: My grandmother used to swim here in a wooden hut on wheels, and two oxen pulled her into the sea. Nobody was allowed to look. She waved at everybody. I've brought the hut. I couldn't find any oxen, so I've asked Iker.
order|A table in nine years|ramon: I've got a reservation at the best restaurant in the country! I made it when I was thirty-eight! I'm forty-seven! I want to cook for THEM. Paella kitchen, and a penthouse somewhere above it, where I can lie down afterward.|Penthouse > Paella kitchen
calm|The chefs are tasting|ramon: There are four of them, and between them they've got more stars than the sky, and they've got my spoon. One of them's frowning. That might just be his face. Nobody move a pea. There AREN'T any peas.
race|The wood choppers|iker: It's two men on two logs, and whoever gets through first is the winner. They've asked me to do the building part. I said that I'd never won anything with a crane before. They said, neither has the crane.|iker:the wood choppers
fixed|The film festival's over|beatriz: All of the film stars have gone home, and they've left everything in their rooms. I've found eleven pairs of sunglasses, and a screenplay about a dog. It's quite good. The dog dies, and then he doesn't.|Cinema,Penthouse,Fan maker,Hat maker,Churro stand,Orange courtyard
rescue|The wind comb|nuria: There are these giant iron claws in the rocks, and the waves come up through them and go "whoosh." A friend of mine bought a house right behind it. He likes sculpture. He doesn't like showers as much as he thought.|L Churro stand,Fan maker,Hat maker
side|The island in the bay|xoan: I've walked a bit further. I can't stop now, my legs just go. There's an island out there, with a little lighthouse, and they row across to it for the festival. They let me row. We went in a circle. I think one of my arms is stronger.
mark|The Ninth Star|ramon: My mother never ate in a restaurant in her life. She said, "Why would I pay someone to do it worse?" I want to make the kind of place that she'd have sat down in. Paella kitchen, and a ballroom on the very top. She loved to dance.|+Paella kitchen;Ballroom ! => ramon: The four of them came to eat. They didn't say a word. They just passed the pan across the table, and one of them wiped it with his bread. Nobody does that in those places.

= zaragoza | .43 | h2 4,1.1 | 0 | 0 | plaza | desert
tall|The wind with a name|marisa: I've driven the truck up, and it's tried to blow me home three times. This wind's so famous that it's got its own songs. But it's the big festival this week, the last one of the year, and everybody's come! Javi was sick in a hat.
order|A mountain of flowers|marisa: Everyone brings one flower, and by the evening they've built a mountain out of them, fifteen meters high. I want an orange courtyard, and a flower shop right on top of it. I brought a lemon blossom. I think that it counts.|Flower shop ^ Orange courtyard
calm|The flowers are going on|pilar: There are three hundred thousand people in this square, and they're all holding a flower, and it's gone so quiet. I've got mine. It's for my husband. He'd have said that it was a waste of a flower.
fixed|Everybody's farewell|lola: We've each put something in. That's my spare stage. I was going to retire it, and then I thought, no, you retire it. That's Manolo's, that's Ramón's, don't put a pea near it, and nobody will admit to the dragon.|Flamenco stage,Guitar shop,Paella kitchen,Orange courtyard,Fan maker,Churro stand,Dragon's nest
race|Mercer's private party|mercer: It's the exclusive festival. It's forty euros, and there's nobody in it. That's what makes it exclusive. // pilar: Young man, I'm eighty-six, and I've had more fun than that at the dentist.|mercer
rescue|The giant-heads|quim: There are people here who wear huge papier-mâché heads, and they chase you down the street with a broom! They all tried to go up the stairs at the same time. In the heads!|R Churro stand,Guitar shop,Student digs
side|Right by the river|carmela: I've got the last fireworks of the year on a barge out there, and I've got nine hundred rockets and one match. The wind's a bit cheeky. I'd get your roof on before midnight. I'd wear a hat, too.
mark|The Last Night of the Fair|lola: So here we are. I want every one of them up there, and I want it loud. Guitar shop, for Manolo, and a flamenco stage on the very top, for me. And you two are going to dance as well. // dolores: I've got my good boots on.|+Guitar shop;Flamenco stage ! => lola: Dolores! Where have you been hiding those feet? // dolores: I told you, I wasn't always a builder. That's eight countries. Italy's next. I've got a cousin in Pisa who says that one of theirs is leaning.
`, it: `
= florence | .32 | - | 2.2 | .24 | plaza | south
@ paolo Paolo|#dca57c|#3a2a20|#c8453a|cap
@ pia Nonna Pia|#dca57c|#ece6de|#5f9a5a|bun
tall|Everything's a masterpiece|chiara: I've come over from Pisa to help you. In this city you can't throw a ball without hitting a masterpiece. Please don't throw anything. And please don't lean on anything, because the ground here's as soft as ours.
order|Nonna's in charge|pia: I've come with Paolo. He's my grandson, he's too thin, and he can't be trusted with a stove. I want a gelato shop, and grandma's parlor right on top of it. I'll need somewhere to watch him eat.|Grandma's parlor ^ Gelato shop
calm|The marble|chiara: There's a block of marble in there, and there's a man with a chisel, and he's working on the nose. He's been working on the nose since March. If he sneezes, we've got a statue of somebody else.
fixed|The guild's storeroom|paolo: I used to be an apprentice here. I lasted for a week. I painted a mustache on somebody, and it turned out that she was a saint. They kept my things. I think they're being nice about it.|Mask maker,Espresso bar,Olive grove,Gelato shop,Bakery,Dance studio
rescue|My nephew's big idea|pia: He said, Nonna, I'll make the walls thinner, and we'll have bigger rooms. I said, Luca, who's going to hold up the bigger rooms? And he kissed me on the head. Look at it.|R Gelato shop,Espresso bar,Tailor
race|The other dome|chiara: Six hundred years ago, two men in this city had a contest to build a dome, and they never spoke again. Now a colleague of mine's building next door. He's stopped saying good morning.|chiara:her colleague
side|Down by the old bridge|paolo: The river came up here once, all the way to the second floor. The goldsmiths on the bridge just picked up their gold, and ran. The ground's never got over it. I'd build fast, and I'd keep an eye on it.
mark|The Long Supper|pia: I want a table with room for everybody, and I want them to sit still, and I don't want to hear about anybody's diet. Olive grove in it, for the oil, and a fancy restaurant on the very top.|+Olive grove;Fancy restaurant ! => pia: Forty-one people! And not one of them had seconds. They had thirds. I've never been so happy. Paolo, sit up straight.

= siena | .33 | - | -2.2 | .24 | plaza | south
@ gianni Gianni|#c98f66|#3a2a20|#3f6fa8|short
tall|Three hills and a horse race|gianni: I deliver pizza! On a scooter! This town's got three hills and no straight roads, and I know every single bump. They race horses around the main square. I asked if I could do it on the scooter. They're thinking about it.
order|Delivery|gianni: I need a pizza kitchen, and I need a gelato shop somewhere above it. If I go quickly enough, one of them's still hot and the other one's still cold. My record's four minutes.|Gelato shop > Pizza kitchen
calm|The horse is in the church|pia: They bring the horse into the church, before the race, to be blessed. He's in there now. If he leaves something on the floor, it's good luck. I'm not making this up, I'm seventy-nine. I'm eighty-one.
race|The snails and the geese|gianni: So every neighborhood's got an animal. I'm a snail! It's okay, we're proud of it. The geese are building a tower. We've hated the geese since 1238. Nobody remembers why. I do. It was a goose.|gianni:the goose neighborhood
rescue|My rolling espresso|paolo: They built it on a slope, and then they built a slope on top of that. I put my espresso down on the third floor, and I picked it up again on the first.|L Gelato shop,Mask maker,Pizza kitchen
fixed|The winner's dinner|gianni: When you win, you have a dinner in the street for three thousand people, and the horse sits at the head of the table. We haven't won since 1996, so we've had a lot of time to get ready for it.|Pizza kitchen,Espresso bar,Opera stage,Gelato shop,Print shop,Flower shop
side|Inside the last bend|gianni: It's the corner where everybody falls off. They put mattresses on the wall! There's a little lot behind the mattresses. I've been in it. Not on purpose.
mark|The Snail's House|gianni: I want the snails to have the best house in the whole town, and I want the geese to be able to see it out of their window. Pizza kitchen, and an opera stage on the very top, so we can sing at them.|+Pizza kitchen;Opera stage ! => gianni: They sang back! The geese! They're really good! We were at it till four in the morning. I still hate them. But, like, less.

= bologna | .33 | - | 2.4 | .25 | rows | south
@ valentina Valentina|#f0c6a2|#1a1a1f|#8a2f3a|bun
tall|A hundred towers|chiara: This city once had a hundred towers. Every rich family had one, and every one of them wanted to be a little bit taller than the neighbors. There are only about twenty left. You can work out what happened to the other eighty.
order|The right sauce|pia: They call it by the name of this city all over the world, and they put it on SPAGHETTI. Spaghetti! I need to sit down. Give me a fancy restaurant, and a family flat somewhere above it, so that I can teach somebody's children.|Family flat > Fancy restaurant
race|Two families|valentina: Two of the old families are at it again. They've been feuding for eight hundred years, over a wall, or a daughter, or possibly a goat. I'm singing for this one. They pay in ham. Win it for me.|valentina:the other family
calm|Warming up|valentina: You don't know who I am? Everybody knows who I am. I'm about to sing a very low note, and hold it until somebody cries. If I hear a bang, darling, it's going to be you.
fixed|The student's trunk|chiara: It's the oldest university in the world, and a student's just left without paying his rent. We opened the door. I've been a professor for twenty years, and I have never seen so much cheese.|Cheese cellar,Student digs,Wizard's study,Espresso bar,Mask maker,Aviary
rescue|The two that lean|chiara: There are two towers here in the middle of town, and they both lean, in different directions. People think it's romantic. This one's a third, and it isn't romantic. It's got a dentist in it.|R Espresso bar,Dentist,Student digs
side|Under the arches|gianni: There are forty kilometers of arches in this city! You can ride through the rain and not get wet! I mean, you're not allowed to. There's a spot behind them where the old canal is. It's sort of a canal still, underneath.
mark|The Hundred and First|valentina: They've had a hundred towers, and not one of them had a stage in it. No wonder they fell down. Fancy restaurant, for before, and an opera stage on the very top, for me.|+Fancy restaurant;Opera stage ! => valentina: They threw flowers. Then somebody threw a ham. A whole one! In this city, darling, that's love.

= venice | .34 | - | -2.5 | .3 | harbor | south
tall|A city on sticks|paolo: This is home! The whole city's standing on wooden poles, stuck into the mud, and it's been like that for a thousand years. Nobody's told it that it's a bad idea. So everything leans, and everything sinks. You'll get used to it.
order|The gondola yard|paolo: My father builds gondolas, and he says that they've got to be crooked, or they'd go in circles. Gondola workshop, and a mask maker right on top of it. That's my brother and me. We don't talk about who's got the better view.|Mask maker ^ Gondola workshop
calm|The glassblower|paolo: She's got a horse on the end of that pipe. A glass one! It's got four legs, and it's got a tail, and it's as soft as honey for about another minute. Please. I still owe her for the last one.
race|The regatta|paolo: My cousin's here, too. He's always here. He's got a new shirt, and he's told everybody that he's going to finish before I've even found my hat. Where's my hat?|paolo:Paolo's cousin
rescue|The water took a corner|salvo: The water came in on Tuesday, and it went out on Wednesday, and it took a bit of the corner along with it. It always brings something back, in my experience. But it's hardly ever a corner.|L Mask maker,Espresso bar,Tailor
@ salvo Salvo|#c98a5e|#a8a29c|#e0b43a|cap
fixed|After the carnival|paolo: For ten days, everybody in the city's wearing a mask, and you don't know who anyone is. I danced with my own aunt. And then it's over, and there's all of this.|Mask maker,Gondola workshop,Ballroom,Espresso bar,Hat maker,Olive grove
side|The little island with the leaning bell|salvo: There's an island out there where all the houses are painted like candy, and the bell tower leans so much that the bell rings itself when it's windy. They've got room for one more. They say that it'll make the tower feel better.
mark|The House of Masks|paolo: I've made nine hundred masks, and they're all in boxes. I want people to walk in and have nine hundred faces look at them. Gondola workshop in there, for my father, and an opera stage on the very top.|+Gondola workshop;Opera stage ! => paolo: My father came to see it. He looked at every one of them. And he found the one that I'd made of him, and he put it on, and he wouldn't take it off. He was crying in it.

= trieste | .34 | 3,1.1 | 2 | .22 | harbor | south
tall|Hold on to the rope|salvo: They've got a wind here that they tie ropes along the streets for, so that the old people have got something to hang on to. I'm fifty-four. I used the rope.
order|Eleven ways to say coffee|gianni: You can't just say "a coffee" here! There are, like, eleven kinds, and they've all got a secret name! I asked for a coffee, and the whole bar went quiet. Espresso bar, with a print shop right on top of it. I'm going to write them all down.|Print shop ^ Espresso bar
calm|The writer|valentina: There's a little man in the corner of that café who's been writing one sentence since 1907. Well, it may be his grandson. He's just lifted his pen. I won't even hum.
fixed|The harbor warehouse|salvo: This used to be the port for a whole empire, and the empire went home, and it forgot its coat. There's a hundred years of things in that warehouse. I found my grandfather's boots. I don't know how they got there, he's from Sicily.|Espresso bar,Whale tank,Gondola workshop,Mask maker,Clock works,Gelato shop
rescue|It leaned into it|salvo: If you live here for long enough, you start to walk at an angle. That house has been here for a hundred and twenty years. When the wind stopped, it very nearly fell on its face.|R Espresso bar,Mask maker,Studio flat
race|The empire strikes back|valentina: Some people from Vienna have arrived. They say that this was theirs until 1918, and could they have a go at the view? They've brought cake. It's excellent cake. We must crush them.|valentina:the people from Vienna
side|The castle on the rocks|pia: There's a little white castle right on the edge of the sea, and they say that whoever sleeps in it dies far from home. So I had a nap in the garden instead. There's a flat bit beside it. Put your hat in your bag.
mark|The Windbreak|salvo: I'd like there to be one place in this town where you can light a match. Gondola workshop at the bottom somewhere, and an olive grove on the very top. If the trees can stand it up there, anybody can.|+Gondola workshop;Olive grove ! => salvo: I sat up there with the trees, and I lit my pipe. One match. I was so surprised that I let it go out.

= verona | .35 | - | -2.4 | .26 | bridges | south
tall|The balcony|valentina: Everybody comes here to look at a balcony, because of two teenagers in a play. They never existed! They stuck the balcony on in 1936! I know the truth, and I still cry every time. Give me something worth crying about.
calm|He's going to ask her|gianni: I delivered a pizza to that guy, and he's hidden the ring in it. In the PIZZA! She's on her second slice. She's going really slowly. I can't watch. I'm going to watch.
order|Letters to Juliet|chiara: People write letters to her, thousands of them, and there's a club here that answers every one by hand. I think that's the best thing I've ever heard. A print shop, please, and a flower shop somewhere above it.|Flower shop > Print shop
race|The other balcony|valentina: Next door, they've put up a second balcony, and they're telling people that it was THIS one. I've never heard such lies. I mean, ours is a lie. But ours is an old one.|valentina:the other balcony
rescue|Two houses that don't get along|pia: His family built that half, and her family built this half, and they weren't going to ask each other for a tape measure, were they? Young people.|L Gelato shop,Print shop,Flower shop
fixed|The opera in the arena|valentina: They do the opera in a Roman arena, with real elephants. I played the queen. The elephant stood on my dress. I held the note! And when it was over they gave me the whole set, and not the elephant.|Opera stage,Ballroom,Mask maker,Print shop,Gelato shop,Haunted hotel
side|On the river island|salvo: The river goes around it in a big loop, and there's a bit in the middle that floods if somebody upstream takes a bath. I caught a very nice fish in the lobby of the last building that was there.
mark|The Happy Ending|valentina: I've died on stage two hundred and eleven times. Poison, daggers, a cough. Just once, I'd like to sing one where they live. Flower shop in it, and an opera stage on the very top.|+Flower shop;Opera stage ! => valentina: They lived. Everyone in the audience had their handkerchief out, and they didn't know what to do with it. So they waved them.

= milan | .36 | - | 2.5 | .26 | glass | green
@ corrado Corrado|#dcb48c|#c9c5c0|#2f3a5f|slick
tall|Stand up straight|corrado: I make suits. I've made suits for kings, and I've told every one of them to stand up straight. I look at this city, and I see a beautiful jacket with no shoulders. Be my shoulders.
order|The window display|corrado: I need a tailor, and I need a mask maker right on top of it. A good suit says who you are, and a good mask says who you'd like to be. I don't do trousers on a Friday.|Mask maker ^ Tailor
race|Fashion week|corrado: There's a man across the street who put a sleeve on a hat. They gave him a prize for it! He's building a tower. I expect that it'll have a zip. I want ours up before he's found it.|corrado:the man with the sleeve hat
calm|The fitting of his life|corrado: He's getting married in an hour, and there are nineteen pins in him. He's been told not to breathe out. If there's a bang, he'll breathe out.
rescue|No lining|corrado: You see? From the front it's marvelous. Then you turn it inside out, and there's nothing holding it up. I've seen it in jackets, and I've seen it in people.|R Tailor,Mask maker,Studio flat
fixed|The last collection|corrado: I told my assistant to get rid of anything that hasn't been worn for a year. She's very thorough. She's twenty-two. I've only just stopped her from getting rid of me.|Tailor,Fashion studio,Gelato shop,Opera stage,Espresso bar,Penthouse
side|Next to the forest of spires|chiara: The cathedral's got a hundred and thirty-five spires, and there's a statue on every one of them, and they're all looking at you. There's a lot right behind it. The metro goes underneath. So does the other metro.
mark|The Perfect Shoulder|corrado: I want it to have one line, from the ground to the sky, and I want it to make people fix their collar when they walk past. Tailor in it, and a penthouse on the very top. No bow.|+Tailor;Penthouse ! => corrado: A bus driver looked up at it this morning, and then he did up his top button. I went back inside, and I had to lie down.

= turin | .36 | 4,1 | -2.4 | .24 | peaks | snow
@ bruno Bruno|#f0c6a2|#8a7a6a|#4a5a3f|cap
tall|Secret chocolate|bruno: Come here. Closer. I hunt truffles. I can't tell you where. I can't even tell you that there are any. But in this town they'll pay for them in chocolate, and I've got a pocketful. So, build, and we never met.
calm|The dog's got something|bruno: That's Gina. She's got the best nose in the whole of the north. She's stopped. She's put one foot up. If you make a noise, she'll look at you, and not at the truffle, and I'll have to sell my house.
order|Hot chocolate and coffee|bruno: They put it in a little glass, in layers, chocolate and coffee and cream, and you mustn't stir it. I stirred it. I was asked to leave. Espresso bar, and a cinema somewhere above it. I can hide in a cinema.|Cinema > Espresso bar
race|The man in the brown hat|bruno: He's been following me. He's wearing the same hat as me! He's got a pig! He wants to know where I dig, and now he's building a tower so that he can see. We've got to be taller. Gina doesn't like the pig.|bruno:the man with the pig
fixed|The museum of Egypt|chiara: The best Egyptian museum outside of Egypt is here, in Turin, and nobody can tell you why. They're changing the rooms around. The cat hotel's not one of the exhibits. At least, I don't think it is.|Cat hotel,Espresso bar,Meteorite museum,Cinema,Mask maker,Olive grove
rescue|He dug in the wrong place|bruno: It wasn't me. I was nowhere near there. I might've been near there. She smelled something, and I had a little look, and it was right underneath the corner.|L Espresso bar,Mask maker,Bakery
side|The hill across the river|bruno: There's a hill with a church on top, and a tree, and next to the tree there's a place where I never found anything. Do you understand me? I never found it. So don't dig. Just put something heavy on it.
mark|Gina's House|bruno: She's fourteen. Her nose isn't what it was. I'd like her to have a nice floor to lie on, and a view, and no pigs. Espresso bar in it, for me, and a greenhouse on the very top, with real dirt.|+Espresso bar;Greenhouse ! => bruno: She found one. In the greenhouse. On the ninth floor! I didn't put it there. I asked everybody. She looked at me as if to say, what did you expect?

= genoa | .37 | 3,.9 | 2.3 | .24 | cove | south
@ ginevra Ginevra|#dcb48c|#3a2a20|#8a5fa8|short
tall|I'm going to be a captain|ginevra: I'm eight. I'm going to sail around the whole world, and I'm not taking my brother. A man from here did it, and he got completely lost, and they named a holiday after him. I've got a compass. I need a really high place to practice looking.
order|Green sauce|pia: You crush the basil, by hand, in a stone bowl. If I see a machine, I'm leaving. I want an olive grove, and a pizza kitchen right underneath it. And the little girl can lick the bowl. She's too thin.|Olive grove ^ Pizza kitchen
calm|The ship in the harbor|ginevra: They're going to launch it! It's been on the land its whole life, and it's never been wet! The lady's got the bottle. It's got to break on the first go, or it's bad luck, so nobody distract her arm.
race|My brother|ginevra: He said girls can't be captains. I said that I've got a compass and he's got a runny nose. Now he's got all of his friends helping him. I don't need friends. I've got you, and you're a professional.|ginevra:her brother
rescue|The street that's a staircase|gianni: There's no road! It's just stairs! I drove up it. I didn't know that until I was halfway up. I may have brushed against a house. I'll pay for it. I've got eleven euros, and a pizza.|R Gelato shop,Gondola workshop,Pizza kitchen
fixed|The captain's supplies|ginevra: I made a list. You need water, and biscuits, and something to do when it's boring. My grandfather said that he'd get me one or two things. He's got a big truck, and he doesn't say no to me.|Arcade,Gelato shop,Juice stand,Gondola workshop,Aviary,Olive grove
side|The old lighthouse rock|salvo: That lighthouse has been there for nine hundred years, and there was a Columbus who looked after it. It's true. There's one flat rock left. I'd have put a light on it, but there's already a light.
mark|The Crow's Nest|ginevra: It's got to be the tallest thing in the harbor, and it's got to have a telescope, and a sign that says NO BROTHERS. Gondola workshop in it, and a star observatory on the very top.|+Gondola workshop;Star observatory ! => ginevra: I saw Africa! It might've been a cloud. I let my brother come up. He cried when he had to go home, so I've made him my second in command.

= cagliari | .38 | 3,1 | -2.3 | .22 | cove | tropic
tall|Flamingos|ginevra: We sailed here! I was the captain for four whole minutes! There are FLAMINGOS! They live in the middle of the town, and they're pink because they only eat shrimp! I'm only going to eat shrimp. Make it really tall, so I can count them.
order|The bread that sings|pia: It's as thin as paper, and when you break it, it sings. So they call it "music paper." I ate a whole symphony. I'd like a bakery, and a jazz club somewhere above it.|Jazz club > Bakery
calm|They're all standing on one leg|ginevra: There are two hundred of them, and they're all asleep, and they're all on the same leg! If one of them falls over, I think that they all will. I'm standing on one leg as well. It's really hard. Hurry up.
fixed|The shepherd's hut|salvo: There's an old man up in the hills who's a hundred and four. He eats cheese, and he walks, and he's never answered a telephone. He's clearing out a few things. He said that he's planning ahead.|Cheese cellar,Weaving studio,Espresso bar,Bakery,Olive grove,Clock works
race|The beach club|gianni: There's this beach club, and it's forty euros for a chair. A CHAIR! For a day! They want to build one that's all chairs. I've got a towel, and a dream, and I've got you guys.|gianni:the beach club
rescue|Older than the Romans|chiara: There are seven thousand stone towers on this island, and they're older than Rome, and nobody knows what they were for. This isn't one of them. This one's from 1974. It's in much worse shape.|L Bakery,Weaving studio,Espresso bar
side|The salt flats|salvo: It's as flat as a plate, and it's white, and it crunches when you walk. I left my boat on it overnight, and in the morning it looked like a cake. The ground's mostly salt. Don't spill your soup.
mark|The Pink Tower of Flamingos|ginevra: They need somewhere to go when it rains. Nobody ever asks a flamingo. Whale tank in it, because that's where you'd keep the shrimp, and an aviary on the very top!|+Whale tank;Aviary ! => ginevra: There were eleven of them up there this morning, and they were all on one leg! And my grandfather counted, and he was on one leg too, and he's seventy-two!

= palermo | .39 | - | 2.6 | .28 | cove | tropic
tall|The loudest market in the world|salvo: This is my city. That man isn't angry, he's selling a lemon. That woman isn't angry, either. She's his wife, and she's buying it. Go up high. You'll hear it just as well.
order|The great rice ball war|salvo: On this side of the island, it's round, and it's a lady. On the other side it's pointed, and it's a gentleman. Families have split up over it. A fancy restaurant, and a gelato shop right on top of it, for the ones who've stopped speaking.|Gelato shop ^ Fancy restaurant
calm|The puppets|ginevra: They're knights, and they're as big as me, and they've got real swords! And they chop each other's heads off! That man's holding up three of them at once, and his arm's shaking. It's nearly the dragon.
race|The fish auction|salvo: There's another boat in, and he's got the same fish as me, and there's only the one buyer, and she says that she'll take it off whoever's got the better building. I don't think she wants the fish. I think she's bored.|salvo:the other boat
fixed|Everything from the corner|pia: I sent Paolo out for an eggplant. He's been gone for three hours. He came back on the back of somebody's three-wheeled truck, and he was singing, and he'd forgotten the eggplant.|Olive grove,Gelato shop,Mask maker,Opera stage,Fancy restaurant,Juice stand
rescue|Somebody moved in early|salvo: They hadn't finished it. But the cousin needed a place, and then his cousin needed a place, and they all liked the sunny side. I know how it goes. I'm one of the cousins.|L Gelato shop,Mask maker,Fancy restaurant
side|The old theater's back lot|valentina: They've got the biggest opera house in the country, and it was shut for twenty-three years, for "a few repairs." I was engaged to sing here in 1974. I've still got the dress on. Let it be finished this time, darling.
mark|The Market That Goes Up|salvo: My mother sold fish in that street for fifty years, and her feet were always wet. I want a market where nobody's feet are wet. Olive grove in there, and a fancy restaurant on the very top. And they can shout as much as they like.|+Olive grove;Fancy restaurant ! => salvo: I walked through it with my shoes off. Dry, all the way up. Then a man shouted at me for an hour about a lemon. She'd have loved it.

= catania | .4 | 4,1.1 | -2.5 | .26 | volcano | south
@ rosalba Rosalba|#a9683f|#2a1f1f|#b9bcc0|curly
tall|She's in a good mood today|rosalba: I study the volcano! I go down into her and take her temperature. She's in a good mood. She only threw one rock at me. You'll feel a bit of a wobble now and again. That's just her clearing her throat.
calm|Listening to the mountain|rosalba: I've got a microphone in the crater, and she's humming. She's got a lovely voice. It's a B flat. When she goes up to a C, we'll all want to be somewhere else. Let me listen.
order|Hot rocks|rosalba: I cooked an egg on her once! Pizza kitchen, please. Don't worry about an oven. And a cave pool somewhere above it, because my boots are smoking.|Cave pool > Pizza kitchen
race|The ash sweepers|gianni: It rained ASH! It's on everything! It's in my pizza! There's another guy who delivers here, and he's got a snow shovel, and he says he can build AND sweep. I've got goggles. Let's go!|gianni:the guy with the shovel
fixed|Under the lava|rosalba: She covered half the city in 1669, and people just built on top of her. We found a whole street down there. Somebody had left the kettle on.|Espresso bar,Pizza kitchen,Mask maker,Cave pool,Dentist,Dragon's nest
rescue|She cleared her throat|rosalba: That one was her, yes. I'd say a three. It might've been a four. My coffee went up in the air, and it came back down in the cup. I've never been so proud of a coffee.|R Espresso bar,Pizza kitchen,Mask maker
side|On the black slope|rosalba: The ground's still warm! Put your hand on it. It's the newest land in the country, it's only from last March. I've slept up there. You don't need a blanket. You do need shoes.
mark|The Mountain Watcher|rosalba: I'd like to be able to see her from my bed. She's been my best friend for twenty-two years, and she's tried to kill me four times. Cave pool in it, and a star observatory on the very top.|+Cave pool;Star observatory ! => rosalba: She put on a show last night. A great red fountain, half a mile high, and there wasn't a sound. I waved. I always wave.

= naples | .41 | - | 2.7 | .28 | volcano | south
@ marcello Marcello|#c98f66|#1a1a1f|#f0e2c8|curly
tall|The only pizza|marcello: There's only one pizza in the whole world, and it's here, and everybody else is eating a hot sandwich. I'm sorry. I get like this. I'm very happy that you've come. Have you eaten? You haven't eaten. Look at you.
order|Ninety seconds|marcello: A pizza kitchen. It's got to be four hundred and eighty-five degrees, and it takes ninety seconds, and I count them out loud. And a family flat right on top of it, for my mother. She counts, too. She's faster.|Family flat ^ Pizza kitchen
race|Pineapple|marcello: He puts PINEAPPLE on it. I've seen it. He did it in front of his own children! He's opening across the street. I can't feel my hands. Build! Build for the children!|marcello:the pineapple man
calm|The dough's asleep|marcello: It's resting. You don't wake up the dough. It's been asleep for twenty-four hours, under a cloth, and it's got such a peaceful face. Look at it. I'd die for that dough.
rescue|The washing|pia: They hang their washing across the street here, from one house to the other, and they'd hung out the whole family's. In the winter. All the coats, wet! Well, it pulled.|L Espresso bar,Gelato shop,Pizza kitchen
fixed|The coffee that somebody else paid for|marcello: You buy two coffees here, and you only drink the one. The other one's for whoever comes in next and can't pay. My grandfather started a list. People have been leaving more than coffee.|Espresso bar,Pizza kitchen,Guitar shop,Opera stage,Gelato shop,Hat maker
side|Over the underground city|rosalba: There's another Naples underneath this one. Tunnels, and caves, and a theater! And over there's the other volcano. Not mine. I don't trust that one. He's too quiet.
mark|The House of the Second Coffee|marcello: I want a place where nobody asks you if you can pay. You come in, you sit down, and somebody's already taken care of it. Espresso bar in it, and a pizza kitchen on the very top.|+Espresso bar;Pizza kitchen ! => marcello: A man came in with no shoes on. He had a pizza. Then he went away, and he came back in a week, and he paid for eleven. ELEVEN! I had to go and stand in the fridge.

= bari | .41 | 3,1 | -2.5 | .24 | harbor | south
tall|Ladies in the street|pia: See those women, sitting outside their doors with a wooden board? They make the pasta with one thumb. Little ears. I've been doing it for seventy years, and that one's faster than me. I want to go up where I can see what she's doing.
order|Little ears|pia: I asked her. She said, "It's all in the thumb." I KNOW it's all in the thumb. A bakery, please, and grandma's parlor somewhere above it, and I'm going to sit in there with a bowl of flour until I've got it right.|Grandma's parlor > Bakery
calm|The bones of Santa Claus|benedetto: Good morning! I'm Brother Benedetto. We've got Saint Nicholas here, in the crypt. The real one! Some sailors stole him, in 1087, and we've been very sorry about it ever since. We didn't give him back, though.
@ benedetto Brother Benedetto|#f0c6a2|#6b4a30|#6b4a30|bald
fixed|The pilgrims' luggage|benedetto: They come from all over the world, and they bring him presents, which I think is rather lovely, when you consider who he is. But I've got nowhere to put them. He's had a whale.|Whale tank,Clock works,Hat maker,Olive grove,Espresso bar,Opera stage
race|The fast thumb|pia: She's putting up a second floor. For the DRYING. Her pasta's going to have a balcony! I'm eighty-four, and I've got a bad hip, and I've got one very good thumb. Get me a hard hat.|pia:the woman with the fast thumb
rescue|The round houses|chiara: Near here they built round houses out of stone, with no cement at all, so that when the tax man came they could pull one rock out, and it'd all fall down. "What house?" they'd say. Somebody's pulled out the rock.|R Bakery,Espresso bar,Hat maker
side|At the end of the sea wall|salvo: They hit the octopus on the rocks here forty times, to make it soft. Forty. I've counted. There's an old fella who does it every morning. He says you can build there, if you don't mind the noise, and he doesn't mind yours.
mark|The Open Door|benedetto: Nobody ever locked a door in this street, and now they're starting to. I think that's sad. I'd like a house that hasn't got one. Bakery in it, and a greenhouse on the very top.|+Bakery;Greenhouse ! => benedetto: Somebody did come in and take something. It was a loaf of bread. And the next day there were two loaves in the same place. I've written to Saint Nicholas about it.

= ancona | .42 | 2,.9 | 2.4 | .24 | harbor | green
tall|The elbow|salvo: The name of this town means "elbow," because of the way it sticks out into the sea. I've got a bad elbow. I feel right at home. There's always a bit of a breeze on an elbow.
order|Smoke signals|benedetto: I climbed up here to ring a bell. It's what we do. But I'm sixty-six, and it's four hundred steps. I'd like a clock works, please, and a gelato shop somewhere under it. I can stop halfway.|Clock works > Gelato shop
calm|The sun comes up twice|salvo: There's one place on this coast where you can watch the sun come up out of the sea, and in the evening it goes back down into it. I've come to see it properly. It's nearly touching the water. Hush now.
race|The ferry to Greece|ginevra: The ferry captain let me see the bridge! And then he said that I couldn't drive it, which is silly. He says he'll be all loaded up before we've finished. I've told him that I'm a captain as well. He saluted me. I've still got to beat him.|ginevra:the ferry captain
rescue|A bit of the hill came down|rosalba: It was in 1982. It wasn't an earthquake, and there wasn't any warning. The hill just got tired, and it lay down. I find that very interesting. The people who live in that one find it less so.|L Gelato shop,Gondola workshop,Studio flat
fixed|The accordion town|gianni: There's a town up the road where everybody makes accordions! I delivered there! They all started playing at the same time, and I can still hear it. They've sent a few things. I think it's to say sorry.|Gondola workshop,Guitar shop,Gelato shop,Dance studio,Olive grove,Bakery
side|The two sisters|salvo: There are two white rocks standing in the sea, and they call them the two sisters. They've been out there together since before there were people. There's a ledge facing them. I thought they might like some company.
mark|The Bell for Sailors|benedetto: When there's a mist, I'd ring the bell, and the boats would come home to it. My arms aren't up to it now. So I'd like something that doesn't get tired. Gondola workshop in it, and a clock works on the very top.|+Gondola workshop;Clock works ! => benedetto: It rang eleven times last night, and eleven boats came in. And then it rang once more. I thought it was broken. I went down to look, and there was a little girl in a rowing boat, with a compass.

= perugia | .43 | - | -2.7 | .28 | plaza | green
tall|Up the escalator|benedetto: They've built an escalator, straight through the inside of the hill, and the old city's in there. You ride up through somebody's cellar, and somebody's street. I've been up it six times today. I'm a man of God, but I do love an escalator.
order|Kisses|bruno: They make a chocolate here with a hazelnut in the middle and a love letter wrapped around it. Gina got one. It said, "Wait for me." I don't know who it's from. I think it's the pig. A bakery, and a cinema right on top of it.|Cinema ^ Bakery
calm|The birds are listening|benedetto: There was a man from near here who talked to birds, and they used to sit down and listen. I thought that I'd try. I've got nine of them, and a pigeon. I'm on the good part. Would you mind?
race|The chocolate festival|bruno: They're making a tower out of chocolate. Fourteen meters! In the SUN! I've said nothing. I've just sat down underneath it, with a spoon. But they've only got till noon, and so they're very, very quick.|bruno:the chocolate tower
fixed|The monastery's spring cleaning|benedetto: We took a vow of poverty, and it turns out that we've been rather bad at it. The abbot found a room. None of us knew about the room. It had a roller coaster in it, and Brother Matteo's gone very red.|Roller coaster,Clock works,Olive grove,Espresso bar,Bakery,Aviary,Mask maker
rescue|The well|chiara: There's a well here that's three thousand years old, and it's fifty meters deep, and it's right there. Yes. Right there. I did ask them whether they'd noticed the well.|R Bakery,Espresso bar,Aviary
side|On the old city wall|bruno: I can tell you about this one, because there's nothing in it. I've checked. Gina's checked. The ground's like butter, and the wall's older than butter. Here's a chocolate. Good luck.
mark|The Quiet House|benedetto: I've lived with a lot of noise in my head, for a man who says so little. I'd like a place where it stops. Olive grove in it, and an aviary on the very top. And there's an escalator. I couldn't help it.|+Olive grove;Aviary ! => benedetto: I went up, and I sat down, and the birds came in. I'd got a whole talk ready. And then I thought, no. You have a turn.

= rome | .44 | 4,1 | 2.6 | .28 | aqueduct | south
@ tullio Tullio|#dca57c|#4a3a30|#c8303a|cap
tall|Ten euros for a photo|tullio: Hail. Tullio, of the Ninth Legion. Ten euros for a photo, fifteen with the sword. I've stood out here for twenty years, and I've watched them dig up this road nine times. Every time, they find another Rome. So good luck with your foundations.
order|When in Rome|tullio: A man can't defend an empire on an empty stomach. Espresso bar, and a fancy restaurant somewhere above it. Emperors upstairs, soldiers downstairs. I've got a card, I can go in either.|Fancy restaurant > Espresso bar
calm|The coin in the fountain|marcello: You throw a coin over your shoulder, and it means that you'll come back. My mother's about to throw hers. She's ninety, and she's never left Naples before. She's got her eyes shut. Nobody push.
fixed|All the way from everybody|pia: They've each sent something, and I've checked it all, and I've wiped it down. That's Corrado's. That's the flamingo girl's. Bruno says that his is a secret, but it's an espresso bar, I can see it from here.|Opera stage,Gondola workshop,Pizza kitchen,Gelato shop,Mask maker,Olive grove,Espresso bar
rescue|Seven hills|tullio: They say that Rome wasn't built in a day. That one was. It was a Thursday. I was standing right here. He said, "What do you think, Tullio?" And I said, "It's fifteen with the sword."|L Espresso bar,Gelato shop,Mask maker
race|Mercer sells the Colosseum|mercer: I've sold the Colosseum. To a very nice couple. They asked me why there's a piece missing, so now I've got to put something in it, and I've got to do it by tonight. // tullio: I've got a sword. It's plastic. I'm not afraid to use it.|mercer
side|Beside the old road|chiara: This road's two thousand three hundred years old, and you can still see where the carts went. They won't let you put anything on it. But there's a strip beside it, between two tombs and a bus stop.
mark|The Eternal Building|tullio: They all came here and built something, and they all said that it'd last forever. Some of it did. I'd like to stand in front of something new, for once. Fancy restaurant, and an opera stage on the very top, for the big lady. // valentina: I heard that. I'll do it anyway.|+Fancy restaurant;Opera stage ! => tullio: She sang, and the pigeons all went up at once, and a whole bus got off to listen. I didn't charge anybody. // dolores: That's nine countries. I've thrown my coin in. Now it's Berlin, and they've sent the instructions ahead. There are forty pages, and they're numbered.
`, de: `
= berlin | .3 | g3 | 0 | 0 | rows | green
@ krause Frau Krause|#f0c6a2|#8f8c90|#4a4a55|short
@ mika Mika|#f6dcc8|#8a4fb0|#2a2a33|bald
tall|Page one|krause: Good morning. Krause, building inspection. You're four minutes early, so that's a good start. Here's the plan. Every third floor, it tells you what goes in next. It isn't a suggestion. I don't make suggestions.
order|The sound check|mika: I play records in a basement, from Friday night until about Monday. I've never seen the upstairs of anything. Can I have a jazz club? And a studio flat somewhere above it. I'd like to find out what a window does.|Studio flat > Jazz club
calm|The signature|krause: I'm going to sign this form now. There are eleven copies underneath it, and I press quite hard. If the table moves, we start again from the top. I've got all day. I've put it in my diary.
fixed|Moving the club|mika: They've sold our building, so we've got to be out by Sunday. I said it's fine, we've only got a few speakers. And then somebody turned the lights on. I've never seen it with the lights on.|Jazz club,Arcade,Pretzel stand,Dance studio,Print shop,Bowling alley
rescue|The one without a plan|krause: This one was built without a plan. I'd like you to look at it for a moment. Just look at it. I bring the trainees here, and I don't say anything, and they all go home and sharpen their pencils.|R Print shop,Studio flat,Arcade
race|The other Berlin|mika: So, for a while, there were two of everything here. Two zoos, two operas. Now there are two clubs, and the other one's building upwards. Their DJ wears a hat indoors. We've got to win this.|mika:the other club
side|Where the wall was|krause: There was a wall here when I was a girl, and my aunt lived on the other side of it. Now it's a strip of grass, and people have picnics. You may build on it. I've checked the form twice. Please do it properly.
mark|The Krause Building|krause: I've inspected nine thousand buildings, and nobody's ever asked me what I'd like. A print shop, for the forms. And a toy maker on the very top. I don't have to explain that.|+Print shop;Toy maker ! => krause: I found one thing wrong. There's a door on the sixth floor that squeaks. I've decided that I like it. Please don't tell the office. // mika: I went up at six in the morning. There's this big orange thing out there. Did you guys know about that?

= rostock | .3 | g3 3,1 | 0 | 0 | harbor | green
@ hinnerk Captain Hinnerk|#eebd98|#a09c98|#2f3f5f|cap
@ emil Emil|#f4d0b0|#b5622f|#4f78a8|cap
tall|Moin|hinnerk: Moin. That's hello, up here. If you say it twice, people think you're chatty. I've been forty years on the ferry to Denmark. I'd like something tall, so I can see if they're looking after it. That's all I've got to say.
order|All aboard|emil: I'm Emil! I'm eight! My grandpa's the captain, but I don't want a boat, I want a TRAIN. It's got to have a model railway! And a hot dog stand right on top of it, because trains have a dining car. I've got a whistle!|Hot dog stand ^ Model railway
calm|Fog horn|hinnerk: Shh. There's a seal on the slipway, and she's got a pup with her. I've moved the ferry to the other side. Four hundred people complained. I said, "Moin," and I closed the window.
race|The Danish ferry|hinnerk: The Danes have sent their fellow over. He's building next door. Nice man. We've passed each other at sea every day for forty years, and we've always waved. I'd quite like to beat him.|hinnerk:the Danish captain
fixed|Lost property|emil: These are all the things people forgot on the ferry! There's an umbrella, and another umbrella, and a WHALE! Grandpa says that the whale came by itself. He says nobody's allowed to ask about the whale.|Whale tank,Pretzel stand,Hat maker,Model railway,Juice stand,Bakery
rescue|It was straight on Monday|hinnerk: The wind's been from the west since Monday. That's what it does to a house. My wife says it's done the same to me.|R Bakery,Tailor,Student digs
side|The end of the long beach|hinnerk: There's a beach up there that goes on for miles, and people sit in big baskets with a roof on, facing away from the wind. That tells you everything you need to know about the wind.
mark|The Little Station|emil: It's got to be for trains AND boats, so Grandpa and me can go to work together. Model railway in it! And a clock works on the very top, because if you don't have a clock, you can't be late, and being late's the best bit.|+Model railway;Clock works ! => emil: The 9:04 to Denmark left at 9:05! I blew the whistle! Everybody waved! // hinnerk: He's put me down for the early shift.

= lubeck | .31 | g3 | 0 | 0 | rows | green
@ swantje Swantje|#f8d6c0|#e8c56a|#e79ab0|cap
tall|It isn't an apple|swantje: Hi! Have an apple! Ha! It's marzipan! So's the pear! So's the sausage, I'm really proud of the sausage. I've made the whole city out of it, and I've run out of table. I need some shelves. Forty stories of shelves.
order|The secret's in the almonds|swantje: I need a bakery, and a castle library somewhere above it, because the recipe's in a book, and the book's in a box, and my great-grandma lost the key. I've been guessing since I was nineteen.|Castle library > Bakery
calm|The sugar pig|swantje: She's for a wedding! She's got three hundred eyelashes! I've done a hundred and ninety. I'm holding my breath, so I'm going to stop talking now. Okay. Now.
fixed|The gate's leaning|krause: This city gate's been sinking in the middle for five hundred years, and both of its towers lean in toward each other, like two old friends. I've been sent to do something about it. I won't. But somebody's been keeping things in the cellar.|Castle library,Bakery,Cheese cellar,Hat maker,Toy maker,Weaving studio
rescue|Marzipan bricks|swantje: So, this was my fault. I sent the bricks out, and I sent the birthday cake out, and I got the labels the wrong way around. The children had a horrible party. And it rained on this one.|L Bakery,Hat maker,Flower shop
race|The chocolate man|swantje: There's a man from Hamburg who dips my marzipan in chocolate, and then he says he INVENTED it! He's putting up a shop. Right there! In front of my apples! Let's go, let's go, let's go!|swantje:the chocolate man
side|On the salt island|hinnerk: They used to bring the salt here by boat and keep it in those crooked houses by the river. All that salt got into the ground. It's good for herring. It's not so good for houses.
mark|The Sweet Tooth|swantje: I want people to come in and not know what's real! Is that a lamp? Lick it! A bakery in it, please, and a cuckoo clock shop on the very top, and I'm going to make ONE of the clocks out of marzipan, and I won't say which.|+Bakery;Cuckoo clock shop ! => swantje: Somebody ate the clock! At a quarter past three! I'm so happy! // krause: It was me. I thought it was the other kind. I've written myself a warning.

= hamburg | .32 | g3 3,1 | 0 | 0 | harbor | green
tall|Three thousand ships|hinnerk: This is a proper harbor. I don't say that about many. There's a man with a loudspeaker who plays every ship its national anthem when it comes in. He waved at me once. I'd like to see him from above.
order|The biggest little railway|emil: They've got the biggest model railway in the WORLD here! It's got an airport! I cried! I need a model railway, and then I need a car factory somewhere above it, because they've got a fire engine that goes to real pretend fires.|Car factory > Model railway
race|The concert hall|brandt: They built a concert hall here, on top of a warehouse, and it took ten years and it cost ten times what they said. It's magnificent. I'm jealous. I've brought an organ. They've brought a whole orchestra. We begin!|brandt:the orchestra
@ brandt Herr Brandt|#ecc8a8|#55525c|#26262e|short
calm|Anthem|hinnerk: He's got the record out. It's for a little boat from Estonia, and it's her first time here. The whole crew's on deck, with their hats off. Let them have it in peace.
fixed|Warehouse nine|mika: It's all coffee and carpets and tea in these warehouses, and it smells amazing. They said I could have whatever was in number nine, if I got it out by morning. I thought it'd be records.|Coffee roaster,Tea room,Tailor,Weaving studio,Juice stand,Whale tank
rescue|Low tide|krause: The river here goes up and down by nearly four meters, twice a day. It's in all the brochures. The man who built this had the brochure. I saw it in his pocket.|L Studio flat,Weaving studio,Bakery
side|The fish market at five in the morning|mika: There's a guy who sells eels out of a truck, and he yells so loud that it's basically music. It's five in the morning. Half of them just got up, and half of us haven't been to bed. There's a spot behind his truck.
mark|The Ship Watcher|hinnerk: I told my wife I'd stop looking at ships when I retired. She laughed so much that she had to sit down. So. Model railway in there, for the boy. And a star observatory on the very top. It works on ships, too.|+Model railway;Star observatory ! => hinnerk: The loudspeaker man saw me up there, and he played one for me. I don't have a country, I've got a ferry. So he played the ferry horn. Moin, I said.

= bremen | .33 | g3 | 0 | 0 | plaza | green
@ vogel Herr Vogel|#f0c6a2|#8a5a3a|#7a5236|bald
tall|The four musicians|emil: There's a statue of a donkey, and there's a dog on the donkey, and a cat on the dog, and a chicken on the cat! And they scared some robbers! That's the best building I've ever seen, and it's made of ANIMALS. Do one like that.
order|Who goes on top|emil: I drew a plan, too. The cat goes ABOVE the noise. So it's a jazz club, and then the cat hotel's got to be on top of that somewhere. Frau Krause looked at my plan for a really long time. She gave it a stamp!|Cat hotel > Jazz club
calm|The bird's on my head|vogel: Is she still there? The little yellow one? She's called Pünktchen. She left my workshop on Tuesday, and I've come two hundred miles after her, and now she's sat down on my head. Nobody sneeze.
fixed|The robbers' house|emil: This is where the robbers LIVED! They ran away, and they left everything! Even the soup! Grandpa says it was a long time ago, and the soup's from the café next door, but I'm still going to guard it.|Cat hotel,Haunted hotel,Pretzel stand,Jazz club,Aviary,Hat maker
race|The rooster's side|vogel: They want to put up a building shaped like a rooster, over there. It's going to crow on the hour. ON THE HOUR! That's the cuckoo's job! We can't have both. People won't know what time it is.|vogel:the rooster people
rescue|Everybody stood on the donkey|krause: It was four animals high, and then somebody added a cow. There are rules about cows.|R Cat hotel,Pretzel stand,Bakery
side|The smallest street in town|swantje: There's a part of town where the streets are so narrow that you've got to walk sideways if you've had lunch! I've had lunch! There's a gap at the end that's been empty for four hundred years. I think it's because nobody could get to it.
mark|The House of Four|emil: It's got to have a bit for the dog and a bit for the donkey and a bit for the cat, and then the CHICKEN! So, cat hotel in it, and an aviary on the very, very top. And it's got to make a noise.|+Cat hotel;Aviary ! => emil: It was so loud! Did you hear it? The robbers definitely heard it! // vogel: Pünktchen's moved in. She says she'll visit on Sundays. I've left the window open at home.

= hanover | .33 | g3 | 0 | 0 | gothic | green
@ aylin Aylin|#c98f66|#2a1d1d|#2f8a86|bun
tall|Perfectly ordinary|krause: People say that this city's boring. I was born here. The trains are on time, the lawns are square, and they speak the clearest German in the country. I don't see what else there is. Please build something sensible.
order|The world's fair|aylin: Hi, I'm Aylin, I design engines. I came up for the big trade fair, and I've walked eighteen miles and I'm still in hall four. Can I get a car factory, and a clock works right on top of it? I've got a demo at noon.|Clock works ^ Car factory
calm|The robot pours the tea|aylin: He's never done it in front of people before. He's got the pot. He's got the cup. He's thinking about it. He's picked up my phone. No, buddy. No. The other one.
race|The company across the hall|aylin: They copied our stand. Same carpet, same plant, same free pens! And now they're going up. They've got a ROBOT, too, and he's wearing a tie. Come on, we can't lose to a guy in a tie.|aylin:the company across the hall
fixed|The king's garden shed|krause: The royal gardens have two hundred thousand plants, and they've all got a label. The shed didn't have a label. We opened it. I've had to have a glass of water.|Greenhouse,Flower shop,Cuckoo clock shop,Toy maker,Clock works,Roller coaster
rescue|Rounding error|aylin: They rounded it down. It was only a half a degree! But they did it on every floor. I've seen this with gearboxes, and a gearbox just makes a funny noise.|L Clock works,Flower shop,Studio flat
side|The elevator that goes around a corner|aylin: So the town hall's got an elevator that goes up the inside of a dome, and it's CURVED. It leans as it goes! I rode it nine times. They asked me to leave. They said I could have the lot next door, if I stopped.
mark|The Sensible Tower|krause: I want it square. I want it to be on time. Car factory in it, and a greenhouse on the very top, with the plants in rows. I've brought my ruler.|+Car factory;Greenhouse ! => krause: It's very sensible. There's a tomato up there that's grown sideways, and it's looking out of the window. I measured it, and then I let it be.

= munster | .34 | g3 | 0 | 0 | plaza | green
@ jonas Jonas|#a86d47|#2a1d18|#d98a4a|short
tall|More bikes than people|jonas: Hey. I study here. Well, I've got a library card. There are twice as many bikes as people in this town, and I've had nine of them stolen, and I think I've stolen eight. Could we go up? There's nowhere left to park.
order|Chapter one|jonas: I've got to hand in three hundred pages on Friday, and I've got a really good title. I need student digs, and a castle library somewhere above them, so that I can hear it judging me.|Castle library > Student digs
calm|Peace treaty|krause: They ended the Thirty Years' War in this town hall. It took them five years of talking, and nobody would go through the door first. There's a class in there now, and they've nearly agreed on a pizza. Don't spoil it.
fixed|The bike shop basement|jonas: So I went down there for a tire, and there are four hundred bikes, and the guy's been there since 1974, and he's got, like, a whole LIFE down there. He says I can have my seat back if we help him move.|Clock works,Coffee roaster,Student digs,Pretzel stand,Print shop,Bowling alley
race|Matching folders|jonas: The law students are building one, too. They've got matching folders. They've read the plan already. They've got QUESTIONS about the plan. I can't let this happen. I owe one of them a toaster.|jonas:the law students
rescue|He leaned his bike on it|jonas: Okay, so, I leaned my bike on it. And then a guy leaned his bike on my bike. And then it was lunch.|R Student digs,Bakery,Print shop
side|The swan's pond|emil: There was a swan here, and she fell in love with a boat! A pedal boat! It was shaped like a swan! They stayed together for two whole winters. It's true! There's a place by the pond. Be nice, in case she comes back.
mark|The Last Page|jonas: I want somewhere with good light, and terrible wifi. Student digs in it, and a castle library on the very top. If I have to climb all the way up to get distracted, I won't be. That's just science.|+Student digs;Castle library ! => jonas: I finished it. Three hundred and one pages. My professor said the title was good. // krause: I read it. Page forty's upside down. I've signed it anyway.

= cologne | .35 | g3 | 0 | 0 | gothic | green
@ greta Greta|#f4cdb0|#c8683a|#c8453a|short
tall|Six hundred years late|brandt: They started this cathedral in 1248, and they finished it in 1880! Six hundred and thirty-two years! And then they said, "Oh, the roof wants doing." I find that very comforting. I've been writing the same organ piece since I was nineteen.
order|The fifth season|greta: There are five seasons here, sweetheart. Spring, summer, fall, winter, and CARNIVAL. It starts on the eleventh of the eleventh at eleven minutes past eleven. I need a hat maker, and a dance studio right on top of it. And I need your tie.|Dance studio ^ Hat maker
calm|The big bell|brandt: They call her Fat Peter, and she weighs twenty-four tons! She hasn't been rung since the winter. He's put his hand on the rope. She starts so quietly. You've got to be quiet first, or you'll miss it.
race|The city down the river|greta: There's a city down the river, and I'm not going to say its name. Their beer's brown, and they think that they've got a carnival. They've come up here with a crane. In COSTUME! Oh, it's on.|greta:the city down the river
fixed|The morning after the parade|greta: We throw three hundred tons of candy off the floats, and the whole town goes home with a bag on their head. And the floats? Well, they've got to go somewhere. I'm a clown, I'm not a parking lot.|Hat maker,Haunted hotel,Dance studio,Roller coaster,Pretzel stand,Toy maker
rescue|Somebody cut its tie off|greta: On Ladies' Day, we go around with scissors, and we cut off every man's tie. This one had a cable on it. In my defense, it was striped.|L Hat maker,Jazz club,Pretzel stand
side|The love locks|jonas: There's a bridge with so many padlocks on it that it weighs more than it did. Two tons of love. I've got one on there. We broke up. I can't find it, and I've looked. There's a bit of ground at the end, where people sit and think about it.
mark|Carnival Hall|greta: It's for the other eleven months, when there's nowhere to wear the hat. I want a dance studio in it, and a toy maker on the very top, and if anyone comes in with a straight face, they've got to dance with me.|+Dance studio;Toy maker ! => greta: The inspector came. In the gray suit! And she did one turn. One! It was perfect. And then she looked at her watch. // krause: I'd allowed four minutes for it.

= frankfurt | .35 | g3 3,1 | 0 | 0 | glass | green
tall|The only skyline in the country|krause: This is the one city where they build as high as they like. There are seventeen banks, and they've all got a better view than the next one. I've checked every window. There are forty thousand. One was open.
order|The green sauce|traudl: There's seven herbs in it, love, and it's got to be the right seven, and if you put dill in it, then you're no child of mine. A greenhouse, please, and a fancy restaurant somewhere above it. And put a scarf on, you look cold.|Fancy restaurant > Greenhouse
@ traudl Oma Traudl|#eebd98|#c9c5c0|#d9a43a|bun
calm|The number on the board|aylin: They're about to ring the bell, and then everybody in there's going to buy my company, or nobody will. I can't look. Is it green? Don't tell me. If anything shakes, they'll think that it's the economy.
race|Bank number eighteen|krause: A bank has applied to build the tallest tower in the city. The application's very good. It's got tabs. There's just one little box that they didn't tick, and so it's yours, if you're quicker than they can find a pen.|krause:the eighteenth bank
fixed|The book fair|jonas: It's the biggest book fair in the world, and on the last day they don't want to carry anything home! I got four hundred books. I got a bookcase. I got a guy's whole STAND. I don't have a car.|Castle library,Print shop,Newsroom,Pretzel stand,Coffee roaster,Tailor
rescue|The bubble|aylin: They say it was worth four hundred million last year. Then somebody had a look at the ground floor, and there wasn't one.|R Pretzel stand,Print shop,Newsroom
side|Apple wine alley|traudl: They serve it in a gray jug here, and it tastes like an apple that's cross with you. By the third one, you've made up with it. There's a little yard out the back. Mind the bench, there'll be someone asleep on it.
mark|Traudl's Tower|traudl: All these people in the suits, and there's not one of them who's had breakfast. I can tell. Pretzel stand in it, right by the door, so they can't get past me. And a penthouse on the very top. I've never had a bath with a view.|+Pretzel stand;Penthouse ! => traudl: I sold six hundred before nine o'clock. And then I went up and I had my bath, and I waved at all seventeen banks. One of them waved back.

= heidelberg | .36 | g3 | 0 | 0 | chateau | green
tall|The most beautiful ruin|jonas: The castle's been struck by lightning twice, and blown up twice, and they never fixed it, and it's the prettiest thing in Germany. I find that really encouraging, as a person. Anyway, I've transferred. I lost my bike.
order|The student jail|jonas: They used to have a jail, just for students! For being too loud! And people were so proud to get in there that they painted the walls. I want an arcade, and student digs right on top of it. I'd like to do my time there.|Student digs ^ Arcade
calm|The tooth museum|vogel: There's a museum in the castle with four hundred years of medicine in little jars. Pünktchen's walking along the shelf. She's stopped next to the one that says "Do not shake." I've got a seed in my hand. Easy. Easy, now.
fixed|The professor's attic|jonas: My professor's retiring. He said, "Take whatever you like, Jonas." He's called me Jonas! In three years, he's only ever called me "You, at the back." So I don't think I can leave any of it behind.|Castle library,Wizard's study,Meteorite museum,Coffee roaster,Cuckoo clock shop,Student digs
race|The other fraternity|greta: There are boys here with little caps and a sword. A SWORD! They've been living in the same house since 1850, and I don't think they've opened a window. They say a clown can't build. Hold my bells.|greta:the boys with the little caps
rescue|Philosophers|krause: There's a path over there where the philosophers used to walk. One of them built this. He told me that nothing's really straight. I said, "Yes, I can see that."|L Student digs,Bakery,Castle library
side|The giant barrel|sepp: They've got a wine barrel in that castle as big as a house! There's a DANCE FLOOR on the top of it! They put the court jester in charge of it once, and they say he never touched water till he was eighty. And then he had ONE glass! Ha!
@ sepp Opa Sepp|#f0b898|#e4dfd8|#b8403a|cap
mark|The Reading Lamp|jonas: There's a light on in every window of this town at two in the morning. It's nice. You feel like you're all failing together. I want a coffee roaster in there, and a castle library on the very top, with the lamp on.|+Coffee roaster;Castle library ! => jonas: I left it on all night, and in the morning there were forty people in there, and nobody'd said a word. Somebody had left me a bike. I think it might be mine.

= freiburg | .37 | g3 | 0 | 0 | peaks | green
tall|The dark forest|vogel: Welcome, welcome! This is where the clocks come from! In the winter the snow's up to the window, so there's nothing to do but carve little birds. I've made four thousand. They all go off at noon. I do recommend a hat.
order|Cake with a whole orchard in it|traudl: There's cherries in it, and there's cream in it, and there's a good splash of something that I don't tell the children about. I'd like a bakery, and a cuckoo clock shop right on top of it. You've got to know when it's cake time. It's now.|Cuckoo clock shop ^ Bakery
calm|One minute to twelve|vogel: Everybody hold still! There are four thousand of them in there, and they've all been set by hand, and it's a minute to! If one goes early, they'll ALL think that it's time. I've seen it happen. I couldn't hear for a week.
race|The digital man|vogel: He's got a clock with no bird in it! It's just NUMBERS! I said to him, "How does it know what time it is, if nobody tells it?" He didn't have an answer. He's going to put a red one on the roof, and it'll blink.|vogel:the digital clock man
fixed|The clockmaker's workshop|vogel: My father made clocks here, and his father, and his father. I haven't thrown anything away, because you never know. That's a cuckoo with no beak. That's a beak. I know I should put them together. I'm sixty.|Cuckoo clock shop,Clock works,Aviary,Toy maker,Log cabin,Bakery
rescue|It struck thirteen|vogel: The clock on the top went wrong, and it struck thirteen, and everybody ran over to one side to have a look. It's a very well-loved clock.|R Cuckoo clock shop,Bakery,Toy maker
side|The little streams|emil: There are tiny rivers in all the streets! And if you fall in one by accident, you've got to marry somebody from here! I fell in TWICE. I had a boat on a string. There's a place where they all go under, and nobody's built on it.
mark|The Biggest Cuckoo Clock in the World|vogel: It's been my dream since I was a boy. You'd see it from Switzerland! Cuckoo clock shop in the middle of it somewhere, and an aviary on the very top, and at noon they'll all come out. Real ones!|+Cuckoo clock shop;Aviary ! => vogel: Noon! The doors opened, and they all came out, hundreds of them, right over the forest! And at a minute past, they all came back in. I hadn't taught them that bit.

= stuttgart | .38 | g2 | 0 | 0 | glass | green
tall|A bit quicker|aylin: This is my town! They invented the car here, and then they all sat in a traffic jam, and they've been working on it ever since. We do things a bit quicker, so the plan's tighter. It's every second floor now. You'll be fine. I've seen your work.
order|The prototype|aylin: I've built a car that runs on apple peel. It goes really well, and it smells like a pie. I need a car factory, and a bakery somewhere above it. You drop the peel straight down the chute. It's so simple! It took me six years.|Bakery > Car factory
calm|First start|aylin: Okay. Nobody's ever turned this key before. If it purrs, I'm a genius. If it coughs, I'm still a genius, but I'll be crying. Everybody breathe in. And nobody drop anything.
race|The guys with the horse|aylin: There's another company in this town, and they've got a horse on the front. They're really fast. They know they're really fast. They've come in sunglasses. It's RAINING. Come on, let's wipe the floor with them.|aylin:the guys in the sunglasses
fixed|Sweep the stairs|krause: They have a rule here that every family takes a turn sweeping the stairs. There's a little sign that you hang on the door. I wept when I saw it. Somebody's cleared out the whole cellar as well, and it's all been dusted.|Car factory,Model railway,Clock works,Coffee roaster,Student digs,Toy maker,Bakery
rescue|It was parked there|aylin: So somebody left the handbrake off, and it rolled down the hill, and, yeah. It's fine! The car's fine! The car's amazing, actually. Look at that bumper.|L Bakery,Coffee roaster,Clock works
side|The vineyard in the middle of town|sepp: They grow GRAPES here! In the middle of the town, on the hillside, between the houses! You can fall off your porch and into a glass! It's steep, though. I had a little sit-down, and I ended up at the train station.
mark|The Engine House|aylin: My dad came here to work on the line for two years. That was in 1968. He's still got his badge. I want a car factory in there, and a model railway on the very top, because that's what he used to build with me on Sundays.|+Car factory;Model railway ! => aylin: He came up in his good suit. He didn't say anything, he just got down on the floor and started fixing the signal. It was four hours before he looked up. He said, "It's a good building, kid."

= munich | .39 | g2 | 0 | 0 | peaks | green
tall|The mountains have come out|sepp: You see those? That's the ALPS! When the warm wind blows, they come right up to the edge of the town, and everybody gets a headache! I walked down from there this morning. I'm seventy-five! Ha! Build me something that I can yodel off!
order|The pretzel's bigger than your head|traudl: I've been selling them for fifty-one years, and if it isn't bigger than your head then it's a cracker. A pretzel stand, please, and a dance studio right on top of it. They dance on the benches anyway. It'll save the benches.|Dance studio ^ Pretzel stand
calm|Eleven mugs|traudl: See that girl? She's carrying eleven of them. In two hands! She's got to get from there to there, and there's a tuba player with his eyes closed in the way. I did fourteen, once. Don't make a sound.
race|The tent next door|sepp: The fellows next door say that their tent's the biggest at the whole fair! And they've got a brass band! Well, WE'VE got a brass band, and it's my brothers! There's nine of us! And we only know the one song! Let's go!|sepp:the tent next door
fixed|Sixteen days later|traudl: The party's over, love, and would you look at it. They had four thousand things in the lost and found last year. Somebody lost his teeth! And somebody lost a wheelchair. Now, how did THEY get home?|Pretzel stand,Hat maker,Roller coaster,Dance studio,Jazz club,Cuckoo clock shop,Bowling alley
rescue|My brother helped|sepp: Ha! Look at it! That's my brother Toni! I said, "Toni, is it straight?" And he put his head on one side, and he said, "It is now!"|R Pretzel stand,Hat maker,Bakery
side|Where the river surfers go|mika: There are people SURFING here. In the middle of the city! There's a wave under the bridge, and it never stops, and they all stand in line in their wetsuits with a coffee. There's a bit of bank next to it. It shakes a bit. It's a good beat, though.
mark|The Yodel Tower|sepp: My grandfather used to yodel across to my grandmother, one mountain to the other, and that's how they got engaged! I want to do it from HERE! Pretzel stand in it, because it's hungry work, and a star observatory on the very top!|+Pretzel stand;Star observatory ! => sepp: I did it! I yodeled! And it went out over the whole town, and it hit the mountain, and it came BACK! And then another one came back, and it wasn't mine! It was a lady! I'm going up again tomorrow. I've combed my mustache.

= regensburg | .39 | g2 | 0 | 0 | bridges | green
tall|The old stone bridge|traudl: They say the bridge builder and the cathedral builder made a bet over who'd finish first, and the bridge man got the devil to help him. That's what my mother told me. He finished first, too. I'm only saying. Would you like a sausage?
order|The oldest sausage kitchen|traudl: They've been frying sausages by that bridge for nine hundred years. They were feeding the fellows who built it! I want a hot dog stand, and grandma's parlor somewhere above it. That's for me. I like to lie down in the smell.|Grandma's parlor > Hot dog stand
calm|The choirboys|brandt: They've sung here for a thousand years! A thousand! And the smallest one's got the solo today, and it's his first. He's seven. He's got a loose tooth. Listen! No, don't listen yet. NOW listen.
race|The devil's builder|greta: So there's a man over there in a red suit, and he says that he'll finish first, and he doesn't want any money for it. He just wants whoever goes in the door first. Ha! I'm sending in a chicken. But let's beat him anyway.|greta:the man in the red suit
fixed|What the flood left|krause: The river comes into the old town every few years. They've marked how high it got on the wall, with the dates. Then they mop up, and they open again at eleven. This is from the last one. I've numbered it.|Bakery,Toy maker,Guitar shop,Clock works,Hat maker,Gondola workshop,Castle library
rescue|A Roman's doorstep|krause: This was built on top of a Roman wall, which was straight. Then it was built on next to a Roman wall, which was a mistake.|L Hot dog stand,Bakery,Guitar shop
side|The island in the river|hinnerk: I've come all the way up the river. It took me nine days. It's a good river, but it doesn't taste of anything. There's an island in the middle, and the current goes around it on both sides. I'd keep to the plan, if I were you.
mark|The Bridge Builder's House|brandt: I shall tell you what I think happened. He didn't know the devil. He just couldn't sleep until it was finished. I know a little about that. A guitar shop in it, and an opera stage on the very top. I'll bring the organ.|+Guitar shop;Opera stage ! => brandt: I finished it! The piece! I played the last note up there, and nobody clapped, because they thought there was more. Thirty-one years! And the little boy said, "Is that the end?" And I said, "YES!"

= nuremberg | .4 | g2 | 0 | 0 | chateau | snow
tall|Higher than the angel|swantje: It's Christmas! It's always Christmas here! I've brought nine kinds of gingerbread, and I've eaten four. There's an angel who comes out on the balcony and opens the market, and I'd like to be up HIGHER than the angel. Is that rude?
order|Santa's other workshop|emil: They've made toys here for six hundred years! I told them I'm a professional, and I showed them my whistle. I need a toy maker! And a model railway somewhere above it! And it's got to go around, and around, and around, and around.|Model railway > Toy maker
calm|The gingerbread cathedral|swantje: It's got four thousand windows, and they're all made of sugar, and I'm putting the last one in with tweezers. I've been at it since September. If it falls down, I'm going to eat it, and I'm going to cry while I eat it.
fixed|The night before|emil: It's Christmas Eve, and it's nearly bedtime, and it's NOT ALL IN! That's for my cousin! That's for a girl called Lotte! That one's moving! I've made a list, and I've checked it two times. Hurry up, hurry up, hurry up!|Toy maker,Model railway,Pretzel stand,Hat maker,Arcade,Bakery,Cuckoo clock shop
race|The plum people|greta: They make little people out of dried plums here. They've got walnut heads, and they look right through you. The plum people want the good corner. I've looked one in the eye, and I blinked first. We have to win this. I won't sleep.|greta:the plum people
rescue|Too much icing|swantje: So it turns out that icing isn't cement. It's really, really close! But then the sun came out.|R Bakery,Toy maker,Pretzel stand
side|Under the castle|krause: There are four floors of cellars under this hill, cut into the rock. They kept the beer in there, and then they kept the paintings in there, when the bombs came. So everything that mattered was saved. Please go carefully on top of it.
mark|The Toy House|emil: It's for kids who didn't get one. You come in, and nobody asks you if you were good. Toy maker in it, and then a roller coaster on the very top! Frau Krause said, "A roller coaster's not on the plan." And then she got out her pen.|+Toy maker;Roller coaster ! => emil: She went on it! She had her hands up! Both of them! // krause: I was checking the height of the ceiling. I checked it four times.

= weimar | .41 | g2 | 0 | 0 | plaza | green
tall|The poets lived next door|jonas: The two greatest writers in the whole language lived in this town, a five-minute walk apart, and they wrote each other a thousand letters. I haven't texted my mom back since March. Could we build something that makes you feel bad, but in a good way?
order|The box with nothing on it|krause: A hundred years ago, there was a school here that threw out all the curly bits. No cherubs. No fringe. A chair was a chair. I've got a photograph of that chair by my bed. A print shop, and a studio flat right on top of it. No fringe.|Studio flat ^ Print shop
calm|The last line|jonas: There's a woman on that bench who's been looking at the same piece of paper for an hour. She's just picked up her pen. I know that face. I've never HAD that face, but I've seen it on other people.
race|The curly bits|krause: A developer's applied to put up something with columns, and a fountain, and a lion. Two lions. I've turned it down four times, and he's sent me a fruit basket. I've turned down the fruit basket. Build something plain, and be quick.|krause:the man with the lions
fixed|The poet's desk|jonas: He kept rotten apples in his desk, because he said the smell helped him write! I tried it. I've got a letter from my landlord. They're moving the whole house for a week, to do the floor, and I said I'd help. I'm holding the apples.|Castle library,Print shop,Newsroom,Greenhouse,Clock works,Student digs,Opera stage
rescue|He rhymed it|brandt: This gentleman was a poet, and he made every floor match the one before! And then he couldn't find anything to go with "kitchen"!|L Studio flat,Print shop,Bakery
side|The park with no corners|sepp: There isn't a straight line in the whole park! They did it on purpose! I've walked around it four times, looking for the gate! There's a fine spot by the river, though, and I've already taken my boots off.
mark|The House with No Curly Bits|krause: I want it so plain that people have to look at the sky behind it. Print shop in it. And a greenhouse on the very top, because a leaf is the one curly thing that I've never been able to find a fault with.|+Print shop;Greenhouse ! => krause: A little girl asked me what it was. I said, "It's a house." And she said, "Oh, good." It's the best review that I've ever had.

= leipzig | .42 | g2 | 0 | 0 | gothic | green
tall|The man with twenty children|brandt: BACH worked here! He had twenty children, and he wrote a new piece every WEEK, and he taught Latin, and he complained about his pay! I've got a cat, and I can't manage a postcard! I need something very tall. I need to be nearer to it.
order|The organ repair|brandt: She's got four thousand pipes, and one of them has a mouse in it. I need a clock works, for the bellows, and a castle library somewhere above it, for the music. And nobody's to hurt the mouse. He's in tune.|Castle library > Clock works
calm|The first note|brandt: I'm about to put down my left foot. It's the lowest note there is. You don't hear it, you just find that you're thinking about your grandmother. Nobody breathe. Oh, it's wonderful, when nobody breathes.
race|The synthesizer|brandt: Mika's brought a BOX. It's got a plug! He says that it can do everything my organ does, and it fits in a taxi! // mika: It's got a cathedral button. // brandt: We'll see! We'll see who's done first! And then I want to try the button.|mika
fixed|The people who walked|krause: In 1989 they came out of that church with candles, on a Monday, and then again the next Monday, and there were more of them each time. And nobody fired a shot. I was in the crowd. I'd brought a spare candle. They've kept everything from that night.|Newsroom,Print shop,Flower shop,Coffee roaster,Bakery,Family flat,Guitar shop
rescue|It went flat|brandt: It was in C major when they built it! And then it settled. It's about a B flat now! I can't sleep in the same street!|R Coffee roaster,Flower shop,Guitar shop
side|The cotton mill|mika: It's this huge old factory, and it's just painters now. Hundreds of them. Nobody knows who's got the key. There's a yard out back, and the floor's sort of bouncy, from the machines. I've got a good feeling about it. It's in my knees.
mark|The Listening Room|brandt: I want a place with a perfect echo. You go in and you clap, and the building claps back. Guitar shop in it, and an opera stage on the very top. And Mika may have a corner. A SMALL one!|+Guitar shop;Opera stage ! => brandt: We played it together. His box and my organ, at two in the morning. // mika: There were four hundred people lying on the floor. // brandt: My cat came!

= dresden | .43 | g2 4,1 | 0 | 0 | gothic | green
tall|They kept the stones|krause: In one night, in 1945, this city was gone. The church lay there in a heap for forty-five years. And then they gave every stone a number, and they put it back. That's what a plan is for. I thought you'd like to know.
order|The green room|aylin: They've got this treasure room here, and everything in it's completely useless and it took somebody eleven years. There's a cherry stone with a hundred faces on it! I want a castle library, to look it all up in, and a clock works right on top of it.|Clock works ^ Castle library
calm|Number 8,390|krause: That's the last stone. It's black, because it's an old one, and all the ones around it are new. There's a man on the scaffold who was four years old when it fell down. He's got the stone in his hands.
fixed|Everybody's sent a box|krause: They've all sent something for the last job. Herr Vogel's is ticking. The captain's says "Moin" on it, and that's all. I made a form for it, and they've all filled it in, in different colors. I've decided not to mind.|Cuckoo clock shop,Model railway,Pretzel stand,Toy maker,Castle library,Car factory,Jazz club
rescue|Just one missing|krause: It's all there, and every piece has got its number. But they've got number 211 where number 112 should be. I found it in the first minute. I've been so happy all day.|L Cuckoo clock shop,Bakery,Print shop
race|Mercer's plan|mercer: I've got a plan as well. It's a picture of a building, and there's a picture of me in front of it, and my arms are like this. I don't know what's behind me. That's for the little people. // krause: He's filled in the form in PENCIL.|mercer
side|The balcony over the river|swantje: They call it the balcony of Europe! You sit up there, and you eat a cake with a hole in it, and the steamers go by! The ground underneath's a bit wobbly, because it's really the roof of some old cannons. I didn't ask. I was eating.
mark|The Numbered House|krause: Every floor will have a number, and the number will be on the plan, and the plan will be on the wall. Castle library in it. And a cuckoo clock shop on the very top. I've come to rather like the little birds.|+Castle library;Cuckoo clock shop ! => krause: It's finished. There isn't a single mistake. I looked for eleven hours. So I drew a very small bird on page forty, where it isn't allowed. // dolores: Ten countries! Ten! Next it's Amsterdam. The houses there are about as wide as my front door, so you'd better have a steady hand.
`, nl: `
= amsterdam | .3 | n.71 | 0 | 0 | rows | green
@ joost Joost|#f0c6a2|#b5622f|#d9762a|cap
@ anouk Anouk|#f4d0b0|#c98a3e|#3f6f9a|long
tall|They taxed the front door|joost: Hoi! So, a long time ago, they charged you tax by how wide your house was. So everybody built them skinny. My neighbor's is two meters wide. He's got one chair. Anyway, I live on a boat, and I'd like to come up in the world.
order|Out of the canal|anouk: They pull fifteen thousand bikes out of the canals every year. FIFTEEN THOUSAND. I fix them, I sell them, and then I see them go back in. A bike repair shop, please, and a studio flat right on top of it, so that I can keep an eye on people.|Studio flat ^ Bike repair shop
calm|The hook on the roof|joost: You see the hook at the top of every house? The stairs are too narrow, so the furniture's got to go up the outside, on a rope. That's my grandmother's piano. That's my cousin, on the rope. He's got a cold.
fixed|Everything that's been on the boat|joost: I've sold the boat! Well, I've sort of sold it. It's sort of sunk. It's only sunk a bit. The guy says he still wants it, but he doesn't want what's in it.|Canal boat dock,Studio flat,Coffee roaster,Jazz club,Cat hotel,Pancake house
rescue|Dancing houses|anouk: They call them the dancing houses, because they're all leaning on each other. It's sweet, until one of them wants to leave.|R Studio flat,Coffee roaster,Flower shop
race|The seven-seat bicycle|anouk: There's a man who rents out a bicycle with a BAR on it. Fourteen people, all pedaling, all singing! It's been in the canal twice. He's putting up a garage. I want ours up first, and I want it up between him and the water.|anouk:the man with the bar bike
side|The narrowest lot in the city|joost: It's as wide as a door, and that's because it was a door. They knocked it down, and nobody knew what to do with the gap. I measured it with my arms. I got stuck. Put your big ones at the bottom.
mark|The Tall Skinny|joost: My whole life, I've lived under the street. I've seen a lot of ankles. I want a canal boat dock in it, so that I don't get homesick, and a penthouse on the very top. I want to see some hats.|+Canal boat dock;Penthouse ! => joost: I've been up there all day. You know what? Everybody's got a bald spot. Everybody! I've never felt so close to people. // anouk: He dropped his bike off the top. It went in the canal.

= haarlem | .31 | n.71 | 0 | 0 | plaza | green
@ femke Femke|#f8d6c0|#e8c56a|#d670a0|long
@ rembert Rembert|#ecc8a8|#6b4a30|#26262e|slick
tall|The price of a tulip|femke: Hello! I grow tulips! Four hundred years ago, one single tulip bulb cost the same as a whole house. A HOUSE! And then one Tuesday, everybody looked at each other, and they went, "It's an onion." Anyway, mine are two euros. Can I have somewhere tall?
order|Put your whole nose in|femke: I need a tulip stand, and a perfume shop somewhere above it. Tulips don't smell of anything, you see. People put their whole nose in, and then they look at me like I've let them down.|Perfume shop > Tulip stand
calm|Hold that pose|rembert: Nobody move! I'm painting the town guard. There are seventeen of them, and they've all paid the same, and they ALL want to be at the front. The one on the left's been holding up a flag since half past nine. His arm's going.
fixed|The bulb shed|femke: My uncle ran it, and he never labeled anything. He said, "It'll be a surprise in April!" Well, it's April. Some of it's tulips.|Tulip stand,Greenhouse,Cheese market,Toy maker,Flower shop,Beehives
race|The plastic ones|femke: There's a man across the market, and his tulips are PLASTIC. They don't die, and they don't need water, and he hoses them down on a Friday. He says that it's the future. Please can we be faster than the future?|femke:the plastic tulip man
rescue|He only painted the front|rembert: I'm a painter. I'm not a builder. They asked me to do a house, and I thought they meant a PICTURE of a house. It was very good. People kept trying to go in.|L Flower shop,Studio flat,Painter's attic
side|Behind the old organ|rembert: Mozart played the organ in that church, when he was ten. I've got a son who's ten, and he eats soap. There's a strip of ground behind it, and it's nice and quiet. It hums a bit, if somebody leans on a pedal.
mark|The Night Shift|rembert: I've painted other people's houses for thirty years, by candle, in a cellar. I'd like some light. North light! A tulip stand in there somewhere, for the color, and a painter's attic on the very top.|+Tulip stand;Painter's attic ! => rembert: I did the whole town from up there. Every roof. And there are seventeen tiny men at the bottom, and every one of them's at the front. // femke: I'm in it! I'm the yellow dot!

= thehague | .32 | n.70 3,1 | 0 | 0 | capital | green
@ tan Judge Tan|#d8a57c|#c9c5c0|#2a2a33|short
tall|Order, order|tan: Good morning. When two countries can't agree, they come to this city, and they sit across a table from each other, and I listen to both of them. It takes about nine years. I don't get many things that finish. I'd very much like to watch you finish something.
order|The long lunch|tan: Country A will only eat pancakes. Country B won't sit near a pancake. So I want a pancake house, and a fancy restaurant somewhere above it, and a great many stairs in between. That's peace. It's mostly stairs.|Fancy restaurant > Pancake house
calm|He's picked up the pen|tan: The gentleman on the left is going to sign. He's been about to sign since Monday. He's taken the lid off the pen. If a door slams, he'll say that it was the gentleman on the right.
race|The appeal|tan: I ruled that this lot was ours. They've appealed. They're allowed to. But while the court's thinking about it, they've started to build. I can't say anything, I'm a judge. But I can look at my watch.|tan:the other side
fixed|Gifts from the nations|tan: Every country sends the Peace Palace a present. It's very kind. There's a clock, and a rug, and a door. One of them sent a smell. We've run out of palace.|Clock works,Castle library,Hat maker,Perfume shop,Opera stage,Aviary
rescue|Both sides had a point|tan: The two owners each built half. I've heard from one of them for four hours, and I've heard from the other one for four hours, and I've got to tell you, they're both wrong.|L Fancy restaurant,Tailor,Print shop
side|Where the city runs out|joost: The tram goes all the way to the beach! You can go and stand in the sea in your work clothes. I mean, you can do that anywhere, but here there's a tram. There's a lot right by the last stop. Hold on to your hat, and your herring.
mark|The House of Agreement|tan: I want a building that nobody can find anything wrong with. Newsroom in it, so that they'll write it down. And a tulip stand on the very top. I've never met a country that was angry at a tulip.|+Newsroom;Tulip stand ! => tan: Both of them came. They stood in the elevator together, and it's a very narrow elevator. And by the time they got to the top, they'd agreed about the elevator. It's a start.

= delft | .33 | n.69 | 0 | 0 | rows | green
@ vandijk Professor van Dijk|#eebd98|#e4dfd8|#e8b93a|short
tall|Below the sea|vandijk: Put your boots on. Do you know where you're standing? You're two meters below the sea. It's just over there, behind that bank of grass, and it would like to come in. I've spent thirty-one years telling it no. Build up. I always tell people to build up.
order|Blue and white|rembert: They make the blue plates here, with the little windmills on them. I painted one in 1994. I did the windmill upside down, and they still talk about it. A tea room, please, so we can use the cups, and a windmill room right on top of it. The right way up.|Windmill room ^ Tea room
calm|The kiln's open|vandijk: There are four hundred cups in there, and they've been in the fire all night, and they're cooling down. If you listen, they make a noise. Ping. Ping. That's a good ping. We don't want any other kind of noise.
fixed|In the professor's bathtub|vandijk: I test my ideas at home, in the bath. I've got a harbor in there at the moment. My husband's been very patient. He's washed at his brother's for a month. But he's said the word "Saturday."|Canal boat dock,Whale tank,Clock works,Windmill room,Castle library,Cave pool
rescue|The crooked church|vandijk: The tower on our old church leans by nearly two meters. They built it on top of a canal. They'd FILLED IN the canal. With what, I asked them. They showed me a potato.|R Tea room,Castle library,Bakery
race|Anouk's ex|anouk: He's a bike mechanic, too. He does those electric ones. He says that you don't even have to pedal. Then what are your LEGS for, Maarten? He's building opposite. Don't look at him. He'll wave.|anouk:Maarten
side|On the dike|vandijk: You can build on a dike, if you ask the dike. I'm not being funny. You put a stick in it, and you listen to the stick. I've listened. It said, "Keep it narrow."
mark|The Dry House|vandijk: There was a flood in 1953, and I was born in the attic. My mother could hear the cows going past the window. So. Tea room in it, and a windmill room on the very top. Pumping. Day and night.|+Tea room;Windmill room ! => vandijk: I slept straight through. In thirty-one years, I've never slept straight through. I woke up, and it was raining, and I thought, oh, good. The tulips.

= rotterdam | .34 | n.69 3,1.1 | 0 | 0 | glass | green
@ noor Noor|#6f432c|#1f1a1f|#e0a030|puffs
tall|Start again|noor: They lost the whole middle of the city in one afternoon, in the war. And everybody said, "Will you put it back like it was?" And Rotterdam said, "No. Let's do something weird." I love that. I moved here for that. Do something weird.
order|Pancakes from everywhere|noor: My grandma's from Suriname, and my husband's from Friesland, so there's a LOT of butter in my house. I want a pancake house, and a family flat somewhere above it. And a fire extinguisher. You don't have to ask why.|Family flat > Pancake house
calm|Eleven thousand boxes|joost: That ship's got eleven thousand boxes on it, and they stack them nine high, and there's a guy up in that crane who does it with a joystick, and he's called Henk. He's putting the last one on. Go on, Henk.
race|The cube people|noor: There's a street here where the houses are all tipped up on one corner. You have to cut a triangle off your sofa! They say that they've got one more in them. They're lovely people. Let's crush them.|noor:the cube house people
fixed|Box number 4,112|joost: Nobody's picked it up. It's been on the dock for six years, and there's no name on it, and something in there plays music at night. So Henk opened it.|Jazz club,Dragon's nest,Pancake house,Coconut stand,Samba studio,Hat maker
rescue|Too weird|noor: Okay. So there IS such a thing as too weird.|L Jazz club,Pancake house,Studio flat
side|Under the swan|anouk: It's a bridge, but everybody calls it the Swan, because of its neck. Every single morning, twenty thousand of us cycle over it, into the wind. And every evening we cycle back, into the wind. I don't know how that works. I've written to somebody.
mark|The Weird One|noor: Make it look like nobody told you no. Canal boat dock in it, and a jazz club on the very top. And when people ask what it's for, I want you to say, "Tuesdays."|+Canal boat dock;Jazz club ! => noor: My grandma came to see it. She stood there for ages, and she said, "Well, it's not finished." And I said, "It IS finished, Oma." And she said, "Good. Don't touch it."

= middelburg | .35 | n.68 3,1.1 | 0 | 0 | harbor | tropic
tall|The gates in the sea|vandijk: I built this. Well, I was one of eleven thousand people. It's a wall across the sea, with sixty-two doors in it, and they stand open, so that the oysters can breathe. And when there's a storm, we shut them. I've got a button. I'm not allowed to show you the button.
order|Oysters before breakfast|noor: They come straight out of the water. You don't chew them, you just sort of think about them on the way down. A fish and chip shop, please, and a fancy restaurant right on top of it. It's the same fish. It's just wearing a tie.|Fancy restaurant ^ Fish and chip shop
calm|The storm warning|vandijk: Right. They're closing the doors. It takes an hour and twenty-two minutes, and they've all got to touch down at the same time. That's the sea, leaning on the other side. I'd like you to be very gentle with the land.
race|The sand castle men|femke: They've brought eight trucks of sand, and a hose, and they're doing the Eiffel Tower. Out of SAND! It's really good, that's what's so annoying. But the tide's coming in, so they're going like crazy.|femke:the sand castle men
fixed|Salvage|joost: There's three hundred years of ships at the bottom, out there. Every now and then the sea gives one back. It always looks sorry about it. This lot came up on Sunday, and it's still dripping.|Canal boat dock,Whale tank,Gondola workshop,Guitar shop,Clock works,Coconut stand
rescue|The tide came in the front door|vandijk: I said to them, "What's your plan for the water?" And they said, "What water?" I'd like you to imagine my face.|R Fish and chip shop,Tailor,Juice stand
side|The very last dune|femke: My grandma says that on a clear day you can see England from here. I've never seen it. I think she just liked sitting down. It's all sand, and the wind comes over the top, and the grass goes flat. It's beautiful. It's a terrible place for a house.
mark|The Storm Watcher|vandijk: Somebody ought to sit up there on a bad night, with a flask and a telephone. I've done it for years, in my car. Windmill room in it, and a star observatory on the very top. I'd like to look at something that isn't coming toward us.|+Windmill room;Star observatory ! => vandijk: There was a storm on Thursday. A nine. I sat up there with my flask, and I watched all sixty-two doors go down. And then the clouds went, and there was Saturn. I forgot to phone.

= breda | .36 | n.67 | 0 | 0 | plaza | green
@ sjef Sjef|#f0b898|#4a3a30|#c8453a|slick
tall|South of the big rivers|sjef: Ah! Come in, come in! Up there, above the rivers, they give you one cookie with your coffee, and then they put the lid back on the tin. Here, we leave the lid OFF! Sit down! Stay a week! And build me something, if there's time between meals.
order|One more with everything|sjef: I want a fries counter, with the mayonnaise, and a bowling alley somewhere above it. You eat, you bowl, you come down, you eat. My doctor says that I need to do more exercise. That's the stairs.|Bowling alley > Fries counter
calm|The horse in the boat|rembert: This is how they took the castle! It was in 1590. They hid seventy soldiers in a boat full of peat, and one of them had a cough. And he begged the others to stop him, so that he wouldn't give them away. He's playing him today. He's really got a cough.
fixed|The peat boat|sjef: We do it every year! Seventy of us, under a blanket, in a boat! It's very historical, and by the end it smells like a cheese. But people will bring THINGS.|Cheese market,Castle hall,Guitar shop,Fries counter,Hat maker,Bowling alley
race|The man with the lid|sjef: He's come down from the north. He's brought his own sandwich. He says that he can build it for half the price, and in half the time, and nobody has to have any fun. I won't have it! Not in Breda!|sjef:the man with the sandwich
rescue|Lunch ran long|sjef: So, we'd done the first three floors, and then it was lunch. And there was a bit of wine with the lunch. And then we did the next three floors. You can see the lunch.|L Fries counter,Hat maker,Cheese market
side|Between two cafés|sjef: They've both got their chairs out, and there's a gap in the middle that they've been arguing about since my father was alive. So you build on the gap! And then they've got to talk to each other. They'll need to borrow sugar.
mark|The House with the Lid Off|sjef: I want a place with one long table, and nobody looks at the clock. Cheese market in there. And an open-air... no, no, what do you call it? A dance studio! On the very top! For after!|+Cheese market;Dance studio ! => sjef: The man with the sandwich came in! He only wanted to ask about the noise. That was on Tuesday. He's still here. He's leading the conga!

= eindhoven | .37 | n.67 | 0 | 0 | glass | green
@ bram Bram|#f4d0b0|#3a2a20|#4f8a8a|short
tall|The lightbulb town|bram: So this whole town's here because of lightbulbs. They made them for a hundred years. I make ones that know what mood you're in. Mine's been on "confused" since March. Could I have somewhere tall? I want to see if they can see it from space.
order|The chair that hugs you|bram: It's a prototype. It hugs you when you sit in it. It's a little bit strong at the moment. I need a clock works, for the springs, and a dentist somewhere above it. That's not connected. I've just got a toothache.|Dentist > Clock works
calm|The smallest thing in the world|bram: There's a machine in there that draws lines so thin that you could fit ten thousand of them on a hair. And if a truck goes past in BELGIUM, it notices. So. Hi. I've taken my shoes off.
race|The printer|bram: There's a team next door, and they're PRINTING a house. It comes out of a nozzle, like toothpaste! It's the coolest thing I've ever seen, and I hate it. We've got a crane. Go, crane!|bram:the house printers
fixed|Design week|bram: So it's over, and nobody's come to get their stuff. That's a lamp made of bread. That's a chair made of lamps. That's a guy asleep. He might be a chair.|Arcade,Car factory,Clock works,Toy maker,Bakery,Cinema
rescue|It learned the wrong thing|bram: I taught the crane to stack things by showing it videos. It turns out that a lot of the videos were cats, pushing things off a table.|R Arcade,Bakery,Clock works
side|The old bulb factory roof|anouk: I came down for a race, and there's a skate park in the old factory! And a place that does waffles! And they've got a cycling roundabout that HANGS IN THE AIR. I went around it forty times. I cried a bit. The lot's behind it.
mark|The Bright Idea|bram: I want a building that lights up when somebody in it has a good idea. I've wired it up already. So it needs somewhere to think, and that's a cinema. And an arcade on the very top. Don't look at me like that, that's where I think.|+Cinema;Arcade ! => bram: It was dark for a week. I got kind of worried. And then there was this kid on the fourth floor, and she said, "What if the DOOR's the bell?" and the whole thing went off like New Year's Eve.

= maastricht | .38 | n.66 | 0 | 0 | bridges | south
tall|Hills!|sjef: You see that? That's a HILL! It's the only part of the country that's got them! People come from all over, and they stand at the top, and they go, "Ooh," and then they're scared to come down. Build me one that's even bigger! I'll bring the pie!
order|The pie with the lattice on|sjef: It's cherry, and it's got a lattice on top, and it's as wide as a cartwheel, and you bring one to every funeral. They're very popular, our funerals. A bakery, please, and grandma's parlor right on top of it. She's got to check the lattice.|Grandma's parlor ^ Bakery
calm|The bookshop in the church|tan: They've turned a church into a bookshop, and it's the quietest place that I've ever been. There's a lady up on the ladder, and she's reaching for the very last book on the very top shelf. I find that I'm holding my breath. I do hope it's a good one.
fixed|Four hundred accordions|sjef: There's a man from here with a violin and a lot of hair, and when he plays in the square, the whole town waltzes! And they've left their things here! That's his piano. And that's somebody's shoe. Well, she'll be back for that.|Opera stage,Guitar shop,Ballroom,Fancy restaurant,Hat maker,Dance studio
race|The Belgians|sjef: They've come over the border for the day! It's four kilometers! And they've brought fries, and they say that the fries are THEIRS! I've never heard such a thing. I mean, they're right. But you don't say it out loud!|sjef:the Belgians
rescue|Nineteen thousand tunnels|vandijk: The hill's hollow. They've been digging stone out of it since the Romans. There are nineteen thousand tunnels in there, and there's a bit of tunnel under this, and now there's a bit of this in the tunnel.|L Bakery,Tailor,Castle library
side|The Roman cellar|rembert: The hotel over there has got a Roman road in its basement. You eat your egg, and you look down, and there's a Roman road. I dropped my egg. There's a place next to it that nobody's dug up yet. Be careful. There might be an egg.
mark|The Waltz House|sjef: I want everyone in it dancing, and the ones who can't dance get carried! Ballroom in it. And a bakery on the very top, so that the smell comes down the stairs and gets you around the waist!|+Ballroom;Bakery ! => sjef: The judge danced! The JUDGE! With my mother! // tan: I've considered the matter carefully. I was led. I have no further comment.

= utrecht | .39 | n.65 | 0 | 0 | gothic | green
@ sem Sem|#c98f66|#2a1d18|#e8792a|short
tall|The church that lost its middle|sem: So the tower's over THERE, and the church is over THERE, and there was a bit in the middle, but it blew away in a storm! In 1674! They never put it back! I'm Sem, I'm ten, I'm a goalkeeper. I'd have caught it.
order|The rabbit who's famous|sem: There's a white rabbit from here, and she's got an X for a mouth, and she's famous in Japan. My sister's got the pajamas. I want a toy maker, and a cinema right on top of it. I don't like the rabbit. I like the popcorn.|Cinema ^ Toy maker
calm|Penalty|sem: Okay. It's four all. If I save this one, we go to the finals, and if I don't, I've got to live in the forest. He's putting the ball down. He's really big. He's got a mustache, and he's NINE. Shh. Shh. Shh.
race|The boys from Amersfoort|sem: They've got matching bags! They've got a coach with a WHISTLE! They said that they'll have theirs up before we've tied our laces, and I don't even have laces, I've got the sticky ones. So we've already won that bit.|sem:the boys from Amersfoort
fixed|The biggest bike garage in the world|anouk: There's room in there for twelve thousand, five hundred bikes. It's under the station. I walked in and I had to sit down. It's so beautiful. Nobody can ever find theirs again. So people just leave things.|Bike repair shop,Soccer field,Coffee roaster,Umbrella shop,Cat hotel,Pancake house
rescue|They took the scaffolding back|rembert: The scaffolding was only on loan. Well, somebody asked for it back. It turns out that it had been doing most of the work.|R Cinema,Pancake house,Toy maker
side|Down on the wharf|noor: The canals here have got a downstairs! There's a little street right along the water, with doors in it, and trees, and you eat your pancake with your feet nearly in. It's the narrowest little ledge. I'd hate you to drop something on a duck.
mark|The Middle Bit|sem: I want to put the middle back! It's only been three hundred and fifty years. Soccer field in it, obviously. And a clock works on the very top, so my mom knows that it isn't dinner yet.|+Soccer field;Clock works ! => sem: I SAVED IT! I dived the wrong way, and it hit my foot! I'm not going to live in the forest! // tan: I've watched it again, several times. The foot was legal.

= zwolle | .4 | n.64 | 0 | 0 | rows | green
@ kees Opa Kees|#eebd98|#e4dfd8|#5b8f5a|cap
tall|Blue fingers|kees: We sold our church bells to the next town, for a fortune, in 1682. And they paid us in PENNIES. So we counted it, all of it, by hand, and it took so long that our fingers went blue. They still call us that. Blue fingers. I'd like a bell back, if you've got one.
order|The cheese goes on a sled|kees: I carried cheese for forty-four years. You have a sled, and a friend, and a special little run, and a straw hat. My friend's got a bad knee now. So I want a cheese market, and an elevator to somewhere nice. A tea room'll do, somewhere above it.|Tea room > Cheese market
calm|The balloon man|femke: It's all made of balloons. The whole thing! It's a house, and it's got a balloon cat, and a balloon bath. There's one left to blow up, and he's gone a bit purple. I've got a rose behind my ear. It's got thorns on it. I've only just noticed.
fixed|All the pennies|kees: We found some more. They were under the town hall. It's sixty-three thousand pennies, and there's a whole lot of other things down there that we must've traded for, and I don't think that we got a good price on any of them.|Cheese market,Clock works,Syrup shack,Pancake house,Hat maker,Windmill room
race|The next town|kees: That's them. That's the ones who bought the bells. Nice folk. We've not spoken in three hundred and forty years. They're building over the road, and every quarter of an hour, they ring them. They don't have to. They just like to.|kees:the next town
rescue|He put the cheese upstairs|kees: You never put the cheese upstairs. It's a Gouda! It's twelve kilos each! And it's round.|R Cheese market,Tea room,Studio flat
side|The river that moves|vandijk: We made the river wider. On purpose! We moved nineteen farms, and we gave it the field. I said to them, if it wants to come in, then let it in over HERE. So this bit's allowed to flood. I'd go up quite quickly, in your place.
mark|The Bell Tower|kees: I won't live to see us get them back. But I'd like to hear one that's ours. Cheese market in it, for my friend with the knee. And a clock works on the very top, with one good bell.|+Cheese market;Clock works ! => kees: It rang at noon. And then it went quiet, and do you know what? They rang back. From over the road. Three hundred and forty years. My friend with the knee stood up.

= groningen | .41 | n.63 3,1.1 | 0 | 0 | plaza | snow
@ jelle Jelle|#f8d6c0|#e8c56a|#6f8fa8|short
tall|Nothing above Groningen|jelle: There's a saying. "Nothing above Groningen." And it's true, it's just sea. I came over from the island this morning, with one sheep. She's called Mabel. I need something high up, she gets bored on the flat.
order|The student with the harp|jelle: My sister studies here, and she plays the harp, and she lives up four flights of stairs. They brought it up in an hour. They've been trying to get it back down since 2024. So can we have student digs, and a jazz club right on top? She says that she'll just stay.|Jazz club ^ Student digs
calm|The ground's settling|vandijk: They took gas out from under here for sixty years, and now and then the ground drops a bit, and all of the cups rattle. It isn't anybody's fault who lives here. That lady's just put her best plates back up on the wall. Let's not be the next thing.
race|The red chimney|sem: There's a company that wants to build a CHIMNEY! It's just a chimney! It doesn't do anything! They think it'll look good on a mug. My aunt lives here, and she says that she's already got a mug.|sem:the chimney company
fixed|Night of the harp|jelle: So we got her down. But we had to take the wall out, and then the lady underneath said, "While you're here..." And then the man underneath HER came out in his slippers.|Jazz club,Student digs,Guitar shop,Grandma's parlor,Coffee roaster,Arcade,Bike repair shop
rescue|She leaned on it|jelle: It's my fault. I tied her to it, just for five minutes, while I got a coffee. She's a very big sheep. She saw a dandelion.|L Coffee roaster,Student digs,Bike repair shop
side|On a little old mound|kees: They used to build up a hill, out of mud and, well, cow. And they'd put the whole village on top of it, and when the sea came in, they'd all sit up there and wait for it to go home again. There's one left that's empty. It's still a bit springy.
mark|The Top of the Country|jelle: I want it so high that you can see my island, and then my mom can wave. Student digs in it, for my sister. And a greenhouse on the very top. It's got to have grass. You know who it's for.|+Student digs;Greenhouse ! => jelle: My mom waved! She used a bedsheet! And Mabel ate the whole roof. // vandijk: I've checked the roof. I've recommended a smaller sheep.

= leeuwarden | .42 | n.62 | 0 | 0 | rows | snow
tall|The eleven cities|sem: There's a race, and it's on ICE, and it goes through eleven cities, and it's two hundred kilometers! But it's only when it's really, really cold, and it hasn't been since 1997! I've brought my skates. I bring them every year. I'm not giving up.
order|They've got their own word for it|jelle: They've got their own language here, and there's a test, and if you can't say "butter, bread, and green cheese," then you're not from here. They threw people in the sea! I need a bakery, and a cheese market somewhere above it. I've been practicing.|Cheese market > Bakery
calm|Is it thick enough?|sem: There's a man with a drill, and he's the ice master, and he's gone out on his tummy. It needs to be fifteen centimeters. He's got the ruler in the hole. He's making a face. What's the face? WHAT'S THE FACE?
race|The pole jumpers|jelle: They've got a sport here where you run at a canal, and you climb up a pole, and it falls over, and hopefully you land on the other side. One guy did twenty-two meters! And they want to win at building as well. They're so healthy. It's awful.|jelle:the pole jumpers
fixed|Waiting for the ice|kees: They've been ready for thirty years. They've got the soup, and they've got the medals, and there's a brass band with the mouthpieces kept warm. They get it all out every winter, and they put it all back in spring. They've asked if it could live somewhere.|Hockey rink,Newsroom,Hat maker,Coffee roaster,Jazz club,Cheese market,Clock works
rescue|Somebody skated into it|sem: It was a really good slide! It was just that there was a house.|R Coffee roaster,Hat maker,Bakery
side|By the crooked old tower|rembert: They began it in 1529, and it started to lean while they were still building it, so they tried to bend it BACK. Now it's a banana! It's got more of a lean on it than Pisa. I've set up my easel. The ground hasn't improved.
mark|The Finish Line|sem: If the ice does come, there's got to be somewhere to finish! And if it doesn't come, there's got to be somewhere to wait. Coffee roaster in it, for the grandpas. And a hockey rink on the very top, so it's ALWAYS cold enough somewhere.|+Coffee roaster;Hockey rink ! => sem: We did it! On the roof! It's twelve meters long, so we had to go around sixteen thousand times! I stopped at forty. But they gave me a medal! // kees: It's the real one. They'd had it ready since 1997.

= texel | .43 | n.61 2,.9 | 0 | 0 | harbor | tropic
tall|More sheep than people|jelle: This is my island! There are fourteen thousand of us, and there are fourteen thousand sheep, and we get along okay. It's always windy. I've never owned an umbrella that lasted. Can you build me something that the wind'll get tired of?
order|Ship's bell|joost: I came on the ferry! By mistake! I fell asleep. This island's covered in old ships' stuff. My room key's tied to an anchor. I'd like a canal boat dock, and a pancake house right on top of it, and could somebody ring Anouk?|Pancake house ^ Canal boat dock
calm|Lambing time|jelle: It's Mabel. It's twins! It might be three. She's in there with my dad, and he's got his sleeves rolled up. It's all right, I'm fine. I'm just going to sit down here on the floor for a minute. Keep it nice and quiet, yeah?
fixed|The beachcomber's barn|jelle: There's an old guy who's walked the beach every morning for sixty years, and he's picked it all up. Bottles, and boots, and four hundred left gloves. He's never found a right one. He's ninety-one, and he says that you can have the barn.|Canal boat dock,Coconut stand,Whale tank,Syrup shack,Windmill room,Pancake house,Toy maker
rescue|A bit of beach left|vandijk: The island's moving. It loses a bit on this side, and it gets a bit on that side. It's been walking east for five thousand years. This house was built by somebody who thought that it'd stopped.|L Pancake house,Canal boat dock,Bike repair shop
race|Mercer buys the sea|mercer: I've bought the sea. All of it, from here to there. It was very reasonable. Now I just need a tower to stand on, so that I can look at it, and tell it where to go. // vandijk: Oh, please. Do tell it where to go. I'll get my flask.|mercer
side|The lighthouse that wore a coat|kees: See the lighthouse? It got shot to pieces in the war, and so they built a new one around the OUTSIDE of the old one, like a coat. You can go up and stand between the two of them. There's a bit of a knoll beside it. Blows like the devil.
mark|The Last House in Holland|jelle: After this, there's nothing till Norway. So I want it to look like somebody's home. Hold on, she's chewing my sleeve. Right. Canal boat dock in it, and a windmill room on the very top. And leave a light on.|+Canal boat dock;Windmill room ! => jelle: It was three! Three lambs! They're called Joost, Anouk, and Professor. // vandijk: I'm told that mine's the one who stands at the fence and looks at the sea. // dolores: That's eleven countries, and I've still got sand in my boots. Next up's Iceland. Everything up there's covered in ice, so nothing stays quite where you've put it. Bring gloves.
`, is: `
= reykjavik | .3 | i1.2 | 0 | 0 | fjord | snow
@ sigga Amma Sigga|#f4cdb0|#e4dfd8|#5f7fa8|bun
@ gudrun Guðrún|#f0c6a2|#c98a3e|#3f6f5a|short
tall|It's only a bit of ice|sigga: Hello, my dear. I'm Sigga. Everybody here goes by their first name, even the president. I've knitted you a hat. Now, it's a little bit slippery. You put a thing down, and it goes for a small walk. You'll get the feeling for it.
order|One ball of wool|sigga: I need a sweater shop, and grandma's parlor right on top of it. I'm eighty. I don't want to look for my needles on another floor. And there's always somebody who needs a sleeve.|Grandma's parlor ^ Sweater shop
calm|The ducks are crossing|gudrun: I drive the bus. I've stopped for the ducks. There are forty of them, and they live on the pond by the city hall, and they walk to the bakery at ten. We're going to be late, and nobody on the bus has said a thing. They've got bread.
fixed|The swap box|sigga: We leave things out on the wall, and whoever needs them takes them. There was a toaster, and then there was a boat. Nobody's needed the last few. I think it's because they're rather big.|Sweater shop,Fishing hut,Coffee roaster,Hat maker,Bakery,Jazz club
rescue|He didn't wait for the salt|gudrun: You put the salt down first. Then you walk. THEN you build. My son-in-law's from Spain, and he's very quick.|R Bakery,Sweater shop,Studio flat
race|The other bus company|gudrun: They've got heated seats. They've got a little screen that tells you about the rock you're looking at. I tell you about the rock! I've known that rock for thirty years! Let's get ours up first.|gudrun:the other bus company
side|By the old harbor|sigga: There's a hot dog stand down there that's been open since 1937. You say, "One with everything," and you don't ask what it is. There's a place next to it. The sea comes over the wall a little, and then it freezes. Go gently.
mark|Snow on your head|sigga: The water here comes up out of the ground already hot. We've never had to boil a thing. Sweater shop in it, please, and a hot spring on the very top. I'd like to sit in it, and have it snow on my head.|+Sweater shop;Hot spring ! => sigga: It snowed on my head! I had the hat on. I've started you a sweater, by the way. I've guessed your arms.

= borgarnes | .31 | i1.3 | 0 | 0 | fjord | snow
@ leifur Leifur|#f4cdb0|#c8683a|#7a5a3c|long
@ asta Ásta|#f4d0b0|#2a2426|#8a2f3a|short
tall|The saga begins here|asta: One in ten people on this island will write a book. I've written eleven. They're all about the same field. A man was killed in it, in the year 978, and it was about a horse, and I'm STILL angry. Build something, and I'll put you in the next one. You'll probably live.
order|Accountant by day|leifur: I'm a Viking on the weekends. The rest of the time, I do people's taxes. They find it confusing. I need a castle hall, for the feast, and a print shop somewhere above it, for the receipts.|Print shop > Castle hall
calm|The last page|asta: I'm killing off Thorgeir. I've known him for nine years. He's got two sentences left. I'm going to need a cup of coffee, and I'm going to need everybody to please put things down softly.
race|The berserkers|leifur: There's another Viking group, from the next fjord. They bite their shields! It's terrible for your teeth. They've started building, and they're doing it with their shirts off, and it's minus four.|leifur:the other Vikings
fixed|The feast|leifur: It was a lovely feast. We only drew the axes once, and that was for the cake. But the hall wants its floor back by noon, and Ásta's gone home with the map.|Castle hall,Fries counter,Hat maker,Print shop,Bakery,Guitar shop
rescue|A very long argument|asta: Two brothers built it. They fell out on the second floor. It took four generations, and it's a wonderful chapter.|L Print shop,Bakery,Fishing hut
side|Where the wind comes down|gudrun: Between the mountain and the bridge, the wind comes down like it's been paid. It'll take a car door off. I tell my passengers, "Hold on to the door." And there's always one, and then there's a door in the sea.
mark|The Book House|asta: On Christmas Eve, we all give each other a book, and then we go to bed and read it. The whole country, in bed, with chocolate. I want a house for that. Print shop in it, and a castle library on the very top.|+Print shop;Castle library ! => asta: You're in it! Chapter twelve. You put a roof on in a storm, and nobody thanks you. It's very moving. // leifur: I've checked the numbers. It's tax deductible.

= stykkisholmur | .32 | i1.4 3,1 | 0 | 0 | harbor | snow
@ bjorn Björn|#eebd98|#8a7a6a|#e0b43a|cap
tall|I'm not crying|bjorn: I'm Björn. I fish. I'm two meters tall, and I lift boats, and I cry at weddings. And at the news. And there was a seal this morning, and it looked right at me. Just, sorry. Just give me a minute. A tall one, please.
order|Shark|bjorn: You take a shark, and you bury it for three months, and then you hang it up for five more. And then you eat it, and you say, "Mm." I need a fishing hut, and a family flat a good long way above it. My wife was clear about the long way.|Family flat > Fishing hut
calm|The eider duck's nest|sigga: She pulls the down out of her own chest, and she lines the nest with it. And we take a little, and we leave her a little, and she doesn't mind, if you're polite. I've got my hand under her now. Good morning, dear.
fixed|The library of water|asta: There's an old library here with no books in it. There are just tall glass pillars, and each one's full of water from a different glacier. I sat there for two hours. One of them had melted away since. They need the basement cleared.|Castle library,Ice cave,Fishing hut,Whale tank,Clock works,Sweater shop
race|My brother's boat|bjorn: My brother's got the same boat as me, but he's painted his. He's in the harbor already. He's waving. I love him so much. I'm going to beat him into the ground. Oh, no. I've gone again.|bjorn:Björn's brother
rescue|It slid on the Sunday|gudrun: It was fine on the Saturday. Then it rained on the ice, and then it froze on the rain. I drove past it on the Monday, and I was in the wrong lane, and so was it.|R Fishing hut,Bakery,Family flat
side|The island you can walk up|bjorn: There's an island in the harbor that's all made of stone pillars, like someone's stacked them. You go up, and the whole fjord's there. Two thousand islands. I proposed there. She said, "Get up, it's wet." The stone's like glass in the winter.
mark|Björn's House|bjorn: I want one where I can see the boat from the bed. Fishing hut in it. And a cinema on the very top. We like the sad ones. I've got my own blanket.|+Fishing hut;Cinema ! => bjorn: It was about a dog. That's all I can tell you. My wife had to drive us home, and we only live on the fourth floor.

= isafjorur | .33 | i1.5 | 0 | 0 | fjord | snow
@ hekla Hekla|#f4d0b0|#c8452a|#d9762a|long
tall|The sun's back|hekla: The mountain's so high that we don't see the sun here for two months. And then, on the twenty-fifth of January, it comes back over the top, for four minutes, and we all have pancakes. I want to be able to see it for five.
order|Rescue team|hekla: I'm on the rescue team. We're all volunteers. I'm a hairdresser. Somebody rings, and I put the scissors down, and I go and get a tourist out of a river. I need a log cabin for the gear, and a pancake house right on top of it.|Pancake house ^ Log cabin
calm|Avalanche watch|hekla: There's a lot of snow up there, and it's thinking. We've moved everybody out of the top street. So let's not give it any ideas. If you've got to sneeze, sneeze into Björn. He's very soft.
fixed|Swapped for a haircut|hekla: People don't always have cash, so they bring me things. I've been doing it for eleven years. I've got a canoe. I've got a piano. I did a wedding party, and now I've got a beehive.|Guitar shop,Beehives,Fishing hut,Canal boat dock,Sweater shop,Hat maker
race|The cruise ship|hekla: There are three thousand people on that ship, and there are two thousand, seven hundred in this town. They all want a coffee. And the ship's people are building their own café! On MY beach! Go!|hekla:the cruise ship
rescue|He used a hair dryer|hekla: He wanted to melt the ice off it. He had the right idea. And he had one side.|L Log cabin,Bakery,Sweater shop
side|The runway with a mountain at the end|gudrun: The planes come in toward the mountain, and then they turn left. They've got to turn left. I've only done it the once. I kept my eyes shut, and a lady sang. There's a strip at the end. It's very smooth. It's too smooth, if I'm honest.
mark|The Four-Minute House|hekla: It's for the twenty-fifth of January. Everybody up the stairs, everybody faces south, and nobody talks. Log cabin in it, and a pancake house on the very top.|+Log cabin;Pancake house ! => hekla: It came up. Five minutes and ten seconds! I timed it. And nobody made a sound, except for one big man at the back.

= akureyri | .34 | i1.6 | 0 | 0 | fjord | snow
@ olafur Ólafur|#f0c6a2|#b9b4b0|#3f8fa8|bald
tall|Red lights|olafur: In this town, the red lights on the traffic signals are in the shape of a heart. They did it after the banks fell down, to cheer everyone up. I didn't vote for it. I do stop for longer than I used to.
order|Rules of the pool|olafur: I run the swimming pool. You WASH first. With soap. I'll be standing there. It's on the sign, in six languages, with a picture. I want a cave pool, and a dentist somewhere above it. He's got the same problem. Nobody listens to him either.|Dentist > Cave pool
calm|Number nineteen|olafur: The water's thirty-eight degrees, and the air's minus nine. There are twelve old men in there, and they've been having the same conversation since 1985. They've nearly finished it. I won't have splashing.
race|The water slide|olafur: The other pool has put in a water slide. With MUSIC. They've got children there who've never been told to walk. Well, I've got my whistle, and I've got my sandals. Let's go to work.|olafur:the other pool
fixed|Left in the changing room|olafur: I've kept it all, and I've dried it, and I've folded it. Nobody's come. That's nineteen pairs of trousers. I do sometimes think about those nineteen people.|Cave pool,Hat maker,Umbrella shop,Sweater shop,Clock works,Guitar shop
rescue|He ran|olafur: Somebody RAN. I said it, and I said it, and I said it. And this is what happens.|R Dentist,Hat maker,Cave pool
side|The garden that shouldn't work|sigga: There's a botanical garden here, a little way under the Arctic Circle, and they've got flowers from Africa in it. Somebody just kept asking them nicely. There's a corner that's frozen over. Ask it nicely.
mark|The Clean Tower|olafur: Everybody washes before they go up. I don't mind how long it takes. Cave pool in it. And on the very top, a tea room, and they can sit there in a towel, and behave.|+Cave pool;Tea room ! => olafur: Nobody ran. Not one person. I looked out from up there, and all the lights had gone red, all down the street. I had something in my eye. It was chlorine.

= husavik | .35 | i1.7 3,1 | 0 | 0 | harbor | snow
@ katla Katla|#f8d6c0|#c98a3e|#c8453a|puffs
tall|Whale town|katla: I'm Katla, I'm named after a volcano! I'm nine! You can see whales from here! Real ones! There was one that jumped right out, and it did a BELLY FLOP. Make me something high, and I'll count them.
order|Lost puffins|katla: The baby puffins fly at night, and they think that the streetlights are the moon, and they land in the ROAD. So we get up, and we put them in a box, and in the morning you throw them off a cliff! It's fine, they like it! I need a puffin nest, and a toy maker right on top.|Toy maker ^ Puffin nest
calm|She's right under the boat|bjorn: She's turned over. She's looking up at us. She's fifteen meters long, and she's as old as my father. Nobody start the engine. Nobody do anything. Oh, look at her eye.
fixed|In the whale museum's garage|katla: They've got a whole blue whale in there! It's just the bones, and I'm as big as its ear! The man said that they need the garage, because they've got another one coming. ANOTHER one!|Whale tank,Puffin nest,Toy maker,Fishing hut,Meteorite museum,Canal boat dock
race|The seagulls' side|katla: There's a man who feeds the SEAGULLS! They're the ones who eat the baby puffins! And he wants to build them a house! I've told him what I think. I said it really loud. Now we've got to win.|katla:the seagull man
rescue|A whale leaned on it|bjorn: It was resting. They get tired. Somebody'd built it too near the edge, and she just put her head down for a moment. I'd have done the same.|L Fishing hut,Toy maker,Bakery
side|Out on the old pier|katla: I'm not allowed on it! It's all ice, and there's a hole. But YOU'RE allowed! If you lie down on your tummy, you can go the whole way without using your legs. That's what my cousin said.
mark|The Puffin Hotel|katla: It's for the ones that get lost. They can stay for one night, and they get a fish. So it's got a whale tank in it, for the fish, and a puffin nest on the very, very top, so they can jump off by themselves!|+Whale tank;Puffin nest ! => katla: Eleven! Eleven puffins! They stood in a line, and the first one looked down, and then he looked at me, and then he WENT! They all went! // bjorn: I'm fine. Everybody keep walking.

= myvatn | .36 | i1.8 | 0 | 0 | volcano | snow
@ freyja Freyja|#f8d6c0|#e8e0cc|#4a5a6a|short
@ einar Einar|#f0c6a2|#8f8c90|#5b6b4a|cap
tall|Smells like eggs|freyja: That's sulfur. You'll stop noticing. I'm Freyja, I study volcanoes. There are thirty-two of them, and about six want attention at any one time. That one's steaming because it's Tuesday. Build where I've put the flag. Don't build where I haven't put the flag.
order|Bread in the ground|freyja: You put the dough in a milk carton, and you bury it by the lake, and you come back tomorrow. The volcano does it. I need a volcano lab, and a bakery right on top of it. It's really the same department.|Bakery ^ Volcano lab
calm|Hidden people|einar: I work for the road office. If there's a rock that somebody lives in, we've got to go around it. I can't say that I've SEEN one. But my grandmother set an extra plate every night, and it was always clean in the morning. They're moving house today. Hats off.
fixed|Einar's filing cabinet|einar: It's every time that a bulldozer broke down, next to a rock, for no reason. Forty-four years of it. They want me to go digital. I did try. The computer broke down, next to a rock.|Castle library,Print shop,Haunted hotel,Clock works,Wizard's study,Ice cave
race|The road straighteners|einar: They've sent a young man up from the city. He's got a ruler. He says that the road should go straight through. Straight through Gunna and Siggi's front room! I've said I'll have a building up there by tonight.|einar:the man with the ruler
rescue|Built on a bubble|freyja: So this field's hollow. The lava went over a wet bit, and it went "blop." There are thousands of them. They didn't look for my flag.|R Bakery,Print shop,Volcano lab
side|The blue pool in the black rocks|olafur: There's a pool out here, in the lava, with no roof on it, and NO SHOWER. They go straight in. I had to go and stand behind a hill. You may build next to it. There's a frost on the rocks, and I won't be responsible.
mark|The House with the Extra Plate|einar: There's nothing to see. I'll say that now. It's just got an empty floor in it, and we don't talk about it. Wizard's study for the paperwork, and a greenhouse on the very top. They like a bit of green.|+Wizard's study;Greenhouse ! => einar: I left a plate up there, with a bit of cake on it. I went back in the morning. // freyja: It was a mouse, Einar. // einar: He'd washed it.

= egilsstair | .37 | i1.9 | 0 | 0 | lake | snow
@ steini Steini|#eebd98|#a8a29c|#8a4a3a|cap
tall|The forest|steini: They've got a saying. "What do you do if you get lost in an Icelandic forest? You stand up." Ha! But this is the real one. They're nine meters! I bring my horse to look at them. I'm Steini. He's Skuggi. We'd both like something to look at.
order|Five gears|steini: Every other horse in the world's got three or four gears. Ours have got five! The fifth's so smooth that you can hold a full mug of beer. I'll show you. I need an alpaca barn, they'll have to share, and a coffee roaster somewhere above it.|Coffee roaster > Alpaca barn
calm|The full mug|steini: There he goes! Flat out, and look at the mug! Not a drop! It's the semifinal, and it's my granddaughter, and she gets it from me. Shh! If there's a bang, he'll go back to third.
fixed|The long lake|einar: There's a worm in that lake. It's as long as the church. It started out as a little one, and somebody put it in a box with a gold ring. I shouldn't worry about it. But they've emptied the boathouse, and they've done it very quickly.|Canal boat dock,Dragon's nest,Fishing hut,Alpaca barn,Toy maker,Coffee roaster
race|The tourists on quad bikes|steini: They've come on those things with the fat wheels! Noisy as a cow in a church! Skuggi won't look at them. They say that they'll be done by lunch. Well, he's never lost to anything that runs on gas.|steini:the quad bikers
rescue|The reindeer came through|steini: There are four thousand of them, and they all go the same way. And this was in the way.|L Alpaca barn,Log cabin,Bakery
side|Behind the waterfall|hekla: I've pulled nine people out of there. They go in behind it, to take the picture, and they come out the quick way. It's all glass underfoot. I'll be standing right here. I've got a rope, and I've got my scissors.
mark|Skuggi's Stable|steini: He's twenty-six. He's earned it. He's going to be on the ground floor, and there'll be someone to talk to on every floor above that. Alpaca barn in it, and a greenhouse on the very top. He likes a carrot.|+Alpaca barn;Greenhouse ! => steini: He went all the way up. In the elevator! And he stood there, and he looked at the whole forest from above. And then he ate the forest that was in the pot.

= seyisfjorur | .38 | i2 | 0 | 0 | fjord | snow
@ palli Palli|#f8d6c0|#b9a07a|#8f7fb8|long
tall|The rainbow road|palli: Hey. So there's a road here that's painted like a rainbow, and it goes up to a little blue church, and there are about seven hundred of us, and we've all got a band. I'm in nine. One of them's just me, breathing. I'd love to hear what that's like from higher up.
order|The sound of a glacier|palli: I put a microphone in a glacier. It's four hours long. It goes, "Mmmmm," and then there's a crack. It's number two in Japan! I want an ice cave, and a jazz club somewhere above it.|Jazz club > Ice cave
calm|Recording|palli: We're rolling. It's the hum of the fjord, with a bit of a cello. This is take forty. Takes one to thirty-nine all had a sheep on them. Take thirty-one's really good, actually.
fixed|The ferry's in|gudrun: There's one boat a week from Denmark, and everybody who's ever ordered anything comes down to meet it. I've taken the seats out of the bus. Is that a BATH? Who's ordered a bath?|Ice cave,Jazz club,Hot dog stand,Model railway,Sweater shop,Cave pool
race|The choir|palli: The choir's building, too. There are sixty of them, and they do everything in harmony. They dig in harmony. It's so beautiful, and it's so much faster than one guy, breathing.|palli:the choir
rescue|It went slightly flat|palli: It was a really good building. And then it sort of slid down to the next note.|R Jazz club,Hot dog stand,Studio flat
side|The singing domes|palli: There are five concrete bubbles up on the hill, and each one hums a different note, if you sing at it. I lived in one for a month. I came out, and I couldn't talk. The path's pure ice. Maybe hum, while you're doing it?
mark|The Quiet Concert|palli: There's no stage, and there are no tickets. You lie down, and we turn the lights off, and the snow does most of it. Ice cave in it. And an opera stage on the very top. I know I said no stage. It's a really good one, though.|+Ice cave;Opera stage ! => palli: Four hundred people came, and they lay down, and it snowed. And at the end, nobody clapped. Somebody just whispered, "Thanks." // bjorn: That was me.

= hofn | .39 | i2.1 3,1 | 0 | 0 | peaks | snow
tall|The glacier's in the garden|freyja: That's the biggest glacier in Europe, and it comes down into people's back gardens. When I was little, it was there, by the gate. Now it's there, by the rock. I've put a flag in. I move the flag every year. So build something that can see it, while it's in.
order|Lobster night|bjorn: They've got a lobster festival. They're very small, and you pull their tails off, and I say sorry to every one. I need a fishing hut, and a fancy restaurant right on top of it. And a box of tissues on each table.|Fancy restaurant ^ Fishing hut
calm|Blue ice|freyja: We're inside it. You hear that? That's water, and it's a thousand years old, and it's going home. This cave will be gone by April. They're never the same two years running. Walk where I walk.
race|The diamond beach|hekla: The icebergs wash up on the black sand, and everybody wants a photo on one. I've got one fellow who's floated off on his twice. Now his friends want to build a platform. I want to build a fence. First one up gets the beach.|hekla:the man on the iceberg
fixed|What came out of the ice|freyja: If you drop something in a glacier, it comes out at the bottom, about sixty years later. That's from an expedition in 1966. They'd like it back. One of them's ninety-three, and he says that there was a sandwich.|Ice cave,Log cabin,Sweater shop,Fishing hut,Guitar shop,Star observatory,Hat maker
rescue|The ice moved out|freyja: It was resting on the ice. And the ice left. I did have a flag there.|L Fishing hut,Log cabin,Sweater shop
side|On the black spit|gudrun: It's black sand, and it's got the sea on both sides, and there's a wind that takes the paint off. They asked me to go and pick somebody up from there in February. I said, "What's he done?"
mark|The Ice Watch|freyja: I want to write down where it is, every day, from the same window. That's it. That's the science. Ice cave in it, and a volcano lab on the very top. Somebody ought to be looking at it when it goes past.|+Ice cave;Volcano lab ! => freyja: It was four degrees below, and it grew. Two centimeters. I know it's only weather. I moved the flag the other way. I'd never done that before.

= vik | .41 | i2.2 2,1 | 0 | 0 | fjord | snow
tall|Never turn your back on it|hekla: That's a black beach, and that's a wave that looks like the others. It isn't. It comes up faster than you can run. I've got a sign, and I've got a light, and I've got a megaphone. Build it up HERE, please, and watch the sea while you're doing it.
order|The trolls in the water|einar: Those three rocks are trolls. They were dragging a ship in, and they lost track of the time, and the sun came up. It's a lesson to us all. I want a clock works, and a log cabin somewhere under it. So that nobody has to run.|Clock works > Log cabin
calm|Katla's sleeping|freyja: Not the girl. The volcano. She's under the glacier, right up there, and she goes off about every sixty years. It's been a hundred and eight. So when she rolls over, we all stop chewing. // katla: I had a nap as well!
fixed|The church on the hill|sigga: If she goes, there'll be a flood, and the church is the only thing that's high enough. So everybody knows to run to the church. We practice. They give you a biscuit. But people do leave their things up there, just in case.|Sweater shop,Family flat,Bakery,Puffin nest,Guitar shop,Clock works,Hat maker
race|Dead Man Four|leifur: They're shooting a show with dragons in it. I was in the back of one. I was "Dead Man Four." And now they want to put up a castle, and it's only got a FRONT! I do taxes for these people. I know what it cost.|leifur:the film crew
rescue|A fake castle|leifur: This is from the last one. There's nothing behind it. It's a castle from here, and from there, it's a plank.|R Castle hall,Hat maker,Log cabin
side|The plane on the sand|gudrun: There's an old plane out there that came down in 1973. They all walked away from it. Now people walk two hours TO it. It's the flattest, slipperiest, emptiest place I know. I'd be as quick as you can.
mark|The High House|katla: It's so that when my volcano wakes up, everybody's got somewhere to go, and there's enough biscuits. Family flat in it. And a puffin nest on the very top, because nobody's told THEM about the church!|+Family flat;Puffin nest ! => katla: We did a practice! Everybody ran up, even Amma Sigga! And we had nine biscuits each! // sigga: I carried the oven.

= selfoss | .43 | i2.4 3,1 | 0 | 0 | fjord | snow
tall|The river under the bridge|gudrun: That's the end of my route. Well, the road goes around the whole island, so it's the beginning, too. I've driven it four thousand times, and it's never looked the same. I've brought everyone. They're all on the bus. They've got opinions.
order|Ice cream in a blizzard|bjorn: We're the only people in the world who'll stand in a line, in a snowstorm, for an ice cream. It's got licorice in it. I need a gelato shop, and a family flat right on top of it. It's so beautiful. Look at them all. They've got snow on their cones.|Family flat ^ Gelato shop
calm|The chess player|asta: There was a great chess player, and he was from America, and nobody wanted him any more, so we gave him a passport. He's buried here, by a little white church. There's a game going on next to it, in his honor. She's just picked up her queen.
fixed|Everybody off the bus|gudrun: Last stop. Take your things! Olafur, that's your towel. Palli, that's your, what is that? It's a what? It's a HUMMING box. Steini, no. You can't leave him here. He's got to get off as well.|Sweater shop,Cave pool,Jazz club,Alpaca barn,Volcano lab,Castle library,Fishing hut
rescue|It went for a walk|sigga: I did say. You put a thing down, and it goes for a small walk. This one's nearly got to the bakery.|L Sweater shop,Bakery,Gelato shop
race|Mercer's ice hotel|mercer: It's a hotel, and it's all made of ice. The beds, the chairs, the towels. It opens in June. // freyja: In June. // mercer: I've had them turn the heating up. I want people to be comfortable.|mercer
side|Where the two continents are|freyja: That's America, and that's Europe, and they're moving apart. It's two centimeters a year. So there's a crack, and it's got ice on it, and somebody's asked if they can have a house there. I've put in two flags. Stay between the flags.
mark|The Whole Way Round|gudrun: I want it to be where everybody ends up. You've been around the whole island, and your feet are wet, and there's a light on. Sweater shop in it, and a hot spring on the very top. I'll keep the bus running.|+Sweater shop;Hot spring ! => sigga: Here's your sweater. I got the arms right! Nobody ever gets the arms right. // dolores: It fits! Twelve countries. Now it's off to Athens, where it's so warm that nobody'll carry much. You only get a few floors at a time, so make them count.
`, gr: `
= athens | .3 | c4 | 0 | 0 | plaza | south
@ stavros Stavros|#c98f66|#4a3a30|#2f4f7a|cap
@ eleni Yiayia Eleni|#dca57c|#c9c5c0|#2a2a33|bun
tall|Captain Stavros|stavros: I'm the captain. The ferry brings you four floors, and then I go and get four more. I don't come back early. I don't come back because you waved. You use what I bring you, and then we'll talk.
order|You're too thin|eleni: I'm Eleni. I'm everybody's grandmother. Sit. Eat. Who did that to your hair? I want a fancy restaurant, and grandma's parlor right on top of it, and I want you to finish what's on your plate.|Grandma's parlor ^ Fancy restaurant
calm|The old stones|dimitra: They've been putting the Parthenon back together since 1975. It's got seventy thousand pieces, and there isn't a straight line in it. That's the last bit of the corner, on the hook. I've waited my whole career for that bit. Please.
@ dimitra Dimitra|#dca57c|#3a2420|#c8a06a|long
fixed|Under the metro|dimitra: Every time they dig a new station, they find a museum. So I go down, and the whole city's late for work, and it's my fault. I've got it all up into the street. Somebody's already tried to park on it.|Sandal maker,Pottery studio,Honey stand,Castle library,Hat maker,Coffee roaster
rescue|He built it from memory|dimitra: He said, "I know the columns, I've seen them a thousand times." I'd like you to draw a bicycle for me. From memory. You see?|R Honey stand,Sandal maker,Bakery
race|The other grandmother|eleni: That's Voula. She says that her pie's better. She puts NUTMEG in it. She's building across the road, so that she can look into my kitchen. I've been praying for her. I've been praying that she trips.|eleni:Voula
side|In the cats' street|nikos: There are about a million cats, and they all know me! I'm Nikos, I'm nine! This street's so steep that they painted steps on it. There's a spot at the top where they all sit. You've got to ask the orange one.
@ nikos Nikos|#c98f66|#2a1d18|#4f9ac8|short
mark|The House with a View|stavros: Everybody in this city wants to see the rock with the temple on. They'll pay double, for a window the size of a hat. I want a house where everyone can see it. Honey stand in it, and a blue rooftop on the very top. Four floors at a time.|+Honey stand;Blue rooftop ! => eleni: I went up, and I brought a little something for everybody. Six trays. // stavros: The elevator's stuck. It's the six trays.

= mykonos | .31 | c4 3,1.1 | 0 | 0 | harbor | south
@ zoe Zoe|#dca57c|#c98a3e|#e79a8a|long
tall|The windmills|zoe: See the windmills? They haven't ground any flour since my grandpa was little. Now people just lean on them, and hold up a drink. I make sandals. I can see everybody's feet from my shop, and I can tell you, nobody here's had any sleep.
order|A pair by noon|zoe: I measure your foot, and I cut the leather, and you come back at twelve, and they fit forever. I need a sandal maker, and a family flat somewhere above it. That's my mom. She likes to shout down.|Family flat > Sandal maker
calm|The pelican's asleep|nikos: He's called Petros, and he's the boss of the whole island! He walks into restaurants, and they give him a fish! He's asleep on the step. He's got his beak in his armpit. I don't think birds have got armpits.
race|Napkins|zoe: It opens at noon, and it closes never. They've got a DJ who throws napkins. They want to build a second one, right on top of the quiet beach, where my mom goes to be quiet. Be quick, she's got a broom.|zoe:the beach club
fixed|The morning boat|stavros: They all missed the ferry. All of them. They were dancing. But I don't wait, so their bags have gone to Crete, and they've come down to the dock in somebody's curtains. You can have what they left.|Sandal maker,Jazz club,Cat terrace,Bowling alley,Juice stand,Dance studio
rescue|The wind has a name|stavros: It's called the meltemi, and it comes in July, and it doesn't knock. I tied my boat down. He tied down a beach umbrella. Look at it.|L Juice stand,Cat terrace,Sandal maker
side|The houses in the sea|dimitra: They built them right on the edge, with a trapdoor in the floor, so that the pirates could load up from underneath. So the sea's in the cellar. It's very pretty. It's a dreadful idea. There's one gap left.
mark|Where You Can Hear a Spoon|zoe: I want a place on this island where you can hear a spoon. Sandal maker in it, and a cat terrace on the very top. If there's a DJ, he's got to take his shoes off and sit with my mother.|+Sandal maker;Cat terrace ! => zoe: The DJ came. He slept for eleven hours. My mom put a blanket on him, and now he does her garden. // nikos: Petros walked in, and they gave him a fish!

= santorini | .32 | c4 | 0 | 0 | volcano | south
@ aris Aris|#b97f56|#1f1a1f|#3f74b8|curly
tall|On the edge of the bang|aris: I paint the roofs. Blue. It's just blue. I've done nine hundred. Three and a half thousand years ago, this was a round island with a mountain on it, and then it was a loud noise, and now it's a cliff. So everybody's got a great view. Don't step back.
order|Every blue there is|aris: There's a blue for the morning, and there's a blue for when you've had a fight. I need a print shop, for mixing, and a blue rooftop right on top of it. I know that it's a small job. It's the only one I like.|Blue rooftop ^ Print shop
calm|The sunset|zoe: There are four thousand people on that wall, and they've all got their phone out, and it's touching the water. When it goes, they clap. They CLAP! The sun! It's never once come back out for a bow. Shh, there it goes.
fixed|The donkey's load|nikos: There are five hundred and eighty-seven steps, and the donkeys used to carry everything up! Now there's a cable car, and the donkeys just stand there and look smug. This is the last load. I think that he's sad. No, he's eating a hat.|Blue rooftop,Honey stand,Pottery studio,Volcano lab,Hat maker,Fancy restaurant
race|The wedding next door|aris: There are eleven weddings today, and one of them wants a tower for the PHOTO. They're going to take it down after! Who does that? I'll be up there painting it, and they'll be pulling the ladder away. Ours first. Ours stays.|aris:the wedding planner
rescue|It wanted to see the view|dimitra: It's been leaning out to have a look for about forty years. I can't really blame it.|L Honey stand,Print shop,Cat terrace
side|The red beach|rosalba: Ciao! I came over from Sicily for the weekend! This one's MUCH worse behaved than mine. Look at that gorgeous red cliff. It falls down all the time! You can build there, if you don't shout. I've been waving at it instead.
mark|Nine Hundred and One|aris: I want to do one that nobody asked me for. Pottery studio in it, because my mother made bowls. And a blue rooftop on the very top, and I'm going to mix a blue that hasn't got a name.|+Pottery studio;Blue rooftop ! => aris: I finished it at six in the morning, and I looked at it, and I looked at the sky, and I couldn't find the edge. I've had to put a little flag on it, so that people don't walk off.

= heraklion | .33 | c4 | 0 | 0 | harbor | south
@ manolis Manolis|#b97f56|#26201f|#3a3a4a|slick
tall|The mustache of Crete|manolis: I am Manolis! This is CRETE! You'll have noticed the mustache! My father had one, and my grandfather, and my grandmother, she had a good one! We dance, we fish, we shout! This isn't shouting! This is how I say hello to a fish!
order|Something to wash it down|manolis: We'll have a little glass, to welcome you! And then another, so the first one isn't lonely! A honey stand, for the throat! And a dance studio, somewhere above it! Nobody walks past a dance in Crete! It's bad for the knees!|Dance studio > Honey stand
calm|The labyrinth|dimitra: So, this is Knossos. It's got thirteen hundred rooms, and the story is that there was a monster in the middle of it. There's a man in there now with a ball of string. He went in on Sunday. I think I can hear him. Shh.
race|My cousin from the next village|manolis: That's my cousin! His village is the one with the WRONG cheese! We've not spoken since the wedding! It was my wedding! He danced longer than me! He's put up two floors already, and look at him! He's not even SWEATING!|manolis:Manolis's cousin
fixed|The bull's room|dimitra: They painted young people jumping over bulls. They'd take it by the horns, and go right over the top. Nobody's sure why. I asked Manolis, and he said, "Why not?" This is what we've cleared out from under it.|Pottery studio,Alpaca barn,Honey stand,Dance studio,Cave pool,Sandal maker
rescue|Somebody fired a gun|manolis: It was a happy wedding! So somebody fired in the air! And the air had a building in it!|R Honey stand,Bakery,Dance studio
side|On top of the sea wall|stavros: It's a good wall. The Venetians built it. It kept out an army for twenty-one years. It doesn't keep out the spray, though. I've seen a man lose a whole sandwich. Keep your floors low in your hand, and your lunch lower.
mark|The House That Dances|manolis: One night, I want the whole island to dance at once, and I want it to be on ONE FLOOR, and I want it to HOLD! Dance studio in it! And an open-air theater on the very top! If it falls down, we'll dance on that!|+Dance studio;Open-air theater ! => manolis: IT HELD! Six hundred people! My cousin came! We danced till the sun was up! I danced longer! // dimitra: They stopped at the same time. I didn't say anything.

= chania | .34 | c4 2,.9 | 0 | 0 | cove | south
@ katerina Katerina|#dca57c|#7a4a2a|#e8b93a|bun
tall|Thyme honey|katerina: My bees go up on the mountain, and they only like the thyme. So the honey tastes of the whole hill. You can have a spoon. One spoon. I've seen people cry. I've had a man propose, and he was only asking for directions.
order|Out of the bees' way|katerina: I need beehives, and a honey stand somewhere under them. They fly out of the top, and it drips down, and I stand at the bottom with a jar. I've explained this to three architects.|Beehives > Honey stand
calm|Moving the queen|katerina: She's in my hand. That's her. Everybody in that whole box will go wherever she goes. I've got to walk from here to there. If she's frightened, we'll ALL be frightened, and there are sixty thousand of them, and there's one of you.
fixed|The gorge|melina: I run up that gorge every morning. It's sixteen kilometers, and at the narrow bit you can touch both sides. It's flooded out the village shop, and I've carried it all up on my back. It's good for the legs. I did the fridge twice.|Honey stand,Juice stand,Fishing hut,Guitar shop,Sandal maker,Clock works
@ melina Melina|#c98f66|#2a1d1d|#d9603f|long
race|The sugar man|katerina: He FEEDS his bees sugar water. He told me so, like it was clever! It tastes of nothing. It tastes of Tuesday. He's building a shop on the harbor, with a bee costume outside. I won't be second to a bee costume.|katerina:the man in the bee costume
rescue|The goats got in|nikos: There are these goats with HUGE horns, and they can climb anything! They climbed up that! All of them went on the one side, because there was a bush!|L Honey stand,Family flat,Sandal maker
side|The lighthouse at the end|stavros: The Egyptians built that lighthouse. Or the Venetians. Or the Turks. Everybody's had a go. You walk out along the wall, and the waves come over, and there's a bit at the end that nobody's claimed. I bring the floors right to it. Don't drop one on my boat.
mark|The Tall Hive|katerina: I want it to be like theirs. Everybody's got a little room, and everybody knows what they're doing, and it smells wonderful. Honey stand in it, and beehives on the very top.|+Honey stand;Beehives ! => katerina: They moved in at eleven, and they were busy by five past. And the whole building hums. I put my ear on the wall, and I forgot what I'd come for.

= rhodes | .35 | c4 | 0 | 0 | fort | south
@ thalia Thalia|#dca57c|#8a2f2a|#8f4fa0|puffs
tall|The giant|thalia: Darling! Do you know what stood here? A man, thirty meters high, made of BRONZE, with his foot on the harbor! An earthquake got him in the knees. Fifty-six years! He had the longest run in the whole show, and he never missed a night. I think of him when my back hurts.
order|The matinee|thalia: I do the old plays. Everybody dies, and then there's a song. I need a tailor, for the robes, and an open-air theater right on top of it. I've got forty seconds to get out of being a queen and into being a goat.|Open-air theater ^ Tailor
calm|The long pause|thalia: She's found out. She's standing there, and she's just found out, and she isn't going to say anything for a whole minute. There are two thousand people, and you could hear an olive. It's the best minute in the theater. Don't you dare.
race|The knights|dimitra: They hold a medieval festival here, and there are four hundred knights, and they've all got a phone in their glove. They're storming the lot next to ours. They're very polite about it. One of them asked me where he could plug in.|dimitra:the knights
fixed|Forty years of plays|thalia: Forty years of plays, in one cellar! That's the throne. That's the other throne. That's somebody's head. It's papier-mâché! It's MOSTLY papier-mâché. We've got to be out by the chorus.|Opera stage,Castle hall,Dragon's nest,Sandal maker,Tailor,Haunted hotel
rescue|The butterfly valley|nikos: There's a valley where there are so many butterflies that it looks like the trees are moving! And a man clapped, and they all flew up, and they landed on THAT.|R Tailor,Flower shop,Honey stand
side|Where his foot was|stavros: There's a deer on a pole there now. That's where his left foot went. I've looked down there. It's just rock, and a shopping cart. But if it held a foot that size, it'll hold you. I've got four floors on deck, and I've got to be in Kos by six.
mark|The New Giant|thalia: I want the boats to see it, and I want them to go, "Oh!" Just once, like that. "Oh!" Tailor in it, for the robes. And an open-air theater on the very top. I'll stand with my foot on the harbor.|+Tailor;Open-air theater ! => stavros: I came around the point at dawn, and I saw it. I've been at sea for thirty-four years. I said, "Oh." // thalia: I HEARD him!

= kos | .36 | c4 3,1 | 0 | 0 | harbor | south
tall|First, do no harm|melina: This is where doctors come from! Hippocrates sat under that tree, and he told everybody to eat less, and sleep more, and go for a walk. That was two and a half thousand years ago, and everyone's STILL looking for a pill. I want stairs in it. Lots of stairs.
order|The checkup|melina: I need a dentist, and a cave pool somewhere under it. You have a soak, and you climb the stairs, and by the time you get to the top you're so healthy that he sends you home. I haven't told him yet.|Dentist > Cave pool
calm|Holding up the tree|dimitra: That's the tree that he sat under. Well, it's the great-grandchild of it. It's completely hollow, and it's being held up by a fence, and some goodwill. They're just changing the one pole. I shouldn't even be breathing this way.
race|The bicycle island|zoe: It's the flattest island we've got, so everybody rides a bike, and there's a man who rents out a bike for SIX. I can't shoe a family that never walks! He's putting up a depot. I've got nothing against him. I've got something against his prices.|zoe:the bike man
fixed|One thing you don't need|melina: I told the whole village to get rid of one thing that they don't need. I meant biscuits! They've brought me a bowling alley.|Bowling alley,Sandal maker,Coffee roaster,Honey stand,Arcade,Pottery studio
rescue|It skipped its exercises|melina: No core strength. You see it all the time. It looks fine in the front, and then you ask it to stand on one leg.|L Dentist,Honey stand,Bakery
side|The hot springs beach|rosalba: The water comes out of the rock at forty-two degrees, and you sit in a ring of stones, and a goat looks at you. I've been in since yesterday. I've gone like a raisin! There's a shelf of rock up there. It's a bit crumbly. So am I.
mark|The Long Stairs|melina: No elevator. I'll say that now. It's got a hundred and forty stairs, and by August, every old lady in the town's going to have legs like a goat. Cave pool in it, and a dentist on the very top.|+Cave pool;Dentist ! => melina: Eleni did it in four minutes! With a tray! // eleni: He's too thin, that dentist.

= chios | .37 | c3 | 0 | 0 | cove | south
tall|The ferry's half empty|stavros: I've got a small boat for this one. It's three floors now, not four. Don't look at me like that. It's a small harbor, and I've got to get out again. Use all three. Then I'll come back.
order|The tree that cries|katerina: There's a tree that only grows on this one end of this one island, and you scratch it, and it cries, and the tears are chewing gum. They used to cut your hand off for stealing it! I want a flower shop, and a perfume shop right on top of it.|Perfume shop ^ Flower shop
calm|The black and white village|aris: They scratch the patterns into the walls, by hand, with a fork. A FORK! Every house in the whole village! He's on the last triangle. I've been standing here for two hours. I only do blue. I feel so small.
race|Rocket war|nikos: At Easter, there are two churches, and they fire ROCKETS at each other! Sixty thousand! They're trying to ring the other one's bell! And now they're both building! Father Theodoros says that he's neutral, but he's got a helmet on.|nikos:the other church
fixed|Columbus's cousin|dimitra: They'll all tell you that Columbus was from here. They've got the same last name. They've got a street. And now somebody's found his trunk, in the attic. It's got a toaster in it. I haven't the heart.|Gondola workshop,Canal boat dock,Castle library,Hat maker,Honey stand,Star observatory
rescue|A rocket went astray|theodoros: It was meant for the bell. I'd like to say that I've no idea who lit it.|R Perfume shop,Honey stand,Print shop
@ theodoros Father Theodoros|#dca57c|#4a3226|#2a2a33|long
side|The sunken steps|stavros: There's a village up there with nobody in it. They all left in one day, two hundred years ago, and nobody's wanted to live there since. But there's a bit of ground down by the water. I don't go ashore. I'll throw you the rope.
mark|The Village That Came Back|theodoros: I go up there on Sundays, and I ring the bell for nobody. I'd like to ring it for somebody. Flower shop in it, and a family flat on the very top. A big one. With noise.|+Flower shop;Family flat ! => theodoros: There were eleven people on Sunday. Three of them were asleep. It was the best sermon I've ever given. // nikos: I lit a rocket! A SMALL one!

= thessaloniki | .38 | c4 | 0 | 0 | bay | south
@ spiros Spiros|#f0c6a2|#a8a29c|#c8303a|cap
tall|The umbrellas|zoe: There's this sculpture on the waterfront, and it's just a lot of umbrellas, going up into the sky. Everybody meets there. My ex used to say, "See you at the umbrellas," and he'd never come. I've got a new one. He comes. He brings a real umbrella.
order|Breakfast at midnight|eleni: They eat here at midnight, and then they eat again at four, and they think that I don't know. I want a bakery, for the custard pie, and a jazz club somewhere above it. Let them come down hungry.|Jazz club > Bakery
calm|The white tower|dimitra: That used to be a prison, and a prisoner painted the whole thing white, all by himself, and they let him go home for it. They're doing it again, for the anniversary. He's up on the rope, with the last bucket. Nobody call out to him.
race|The boy with the laptop|spiros: I'm a BANDLEADER, madam! Forty men, in helmets! And there's a boy over there with a laptop and a cat, and he's got more people than I have! He's putting up a stage. We shall put up a BIGGER one! In step!|spiros:the boy with the laptop
fixed|The old market|eleni: I know everybody in this market, and they know me, and that's why they've all gone pale. They're doing the roof, so it's got to be out. Careful with that one, he undercharges.|Cheese market,Honey stand,Sandal maker,Jazz club,Coffee roaster,Bakery,Cat terrace
rescue|He said he'd be right back|spiros: The foreman went for a coffee. It was an ICED coffee. You can't rush them. That was in the spring.|L Coffee roaster,Jazz club,Bakery
side|On the long waterfront|aris: It's five kilometers, and there's nothing between you and Mount Olympus. You can see where the gods live! I've never seen anybody in. There's a place at the end where the bench is. Watch the wind. It's always somebody's birthday up there.
mark|The Midnight House|zoe: It's for when you've missed the last bus, and you don't mind. Bakery in it, with the light on. And a blue rooftop on the very top, so you can see it get light. He said he'd meet me there.|+Bakery;Blue rooftop ! => zoe: He came. He was early! He'd brought two umbrellas, and it didn't even rain. We used them anyway.

= kavala | .35 | c3 | 0 | 0 | aqueduct | south
tall|Arches over the traffic|spiros: We have here an AQUEDUCT, sixty arches, and the trucks go underneath it! I've marched my band through every single one. We lost a tuba in the thirty-first. It's simply too wide. We could still hear him, for a while.
order|The fish that jump|stavros: The best sardines are from here. They don't need salt, and they don't need lemon. They need four minutes. I want a fishing hut, and a fancy restaurant right on top of it. If it's any further than that, then it's old.|Fancy restaurant ^ Fishing hut
calm|The last tobacco scale|dimitra: The whole town used to work in tobacco. There's one lady left who can tell you the weight of a leaf with her hand. She's ninety-four. She's got one on her palm now, and she's closed her eyes. They're going to check her on a machine.
race|The bakery's cousin|eleni: They make a cookie here with so much sugar on it that you mustn't laugh, or you choke. There's a man who makes it with HALF the sugar. For health! He wants to build. I've never been so angry, and I've met Voula.|eleni:the half-sugar man
fixed|The pasha's house|dimitra: A boy from this street went off to Egypt, and he ended up running the whole place. He sent his mother back a present every month. She kept them all in the spare room. I don't think she ever opened one. This is the spare room.|Aviary,Castle hall,Coconut stand,Perfume shop,Hat maker,Ballroom
rescue|Two tubas|spiros: I told them, one tuba on EACH side.|R Fishing hut,Honey stand,Perfume shop
side|The foot of the castle|nikos: There's a secret tunnel under the castle! I went in, and I came out in a lady's kitchen! She wasn't even surprised. She gave me a cookie, and I laughed, and I nearly died! There's a flat bit next to her washing.
mark|The Thirty-Second Arch|spiros: I want an arch that a tuba can go through. It's all I've ever asked. Perfume shop in it, I don't mind that. And an opera stage on the very top, and we'll come marching out of it at noon, forty abreast!|+Perfume shop;Opera stage ! => spiros: We found him! The tuba! He'd gone round and round, and he'd married a girl from the thirty-first arch. They've got three children. They all play the flute, thank heaven.

= meteora | .36 | c3 | 0 | 0 | peaks | south
tall|Closer to the ceiling|theodoros: Welcome! I live up there. On top of that rock. For five hundred years, they pulled us up in a net. Somebody asked the abbot how often they changed the rope, and he said, "When it breaks." We've got stairs now. I do miss the net.
order|The bread and the bell|theodoros: We get up at four. It isn't as bad as it sounds. It's worse. I'd like a clock works, please, and a bakery somewhere under it. If I can smell it, I'll go toward it.|Clock works > Bakery
calm|The falcon's chicks|nikos: There's a nest on the cliff, and they've got three babies, and today they're going to jump! It's a thousand feet down! Father Theodoros has got his fingers in his ears. I don't know how that'll help.
fixed|Up in the basket|stavros: I can't bring a boat up here. It's a mountain. So I've put it all in a basket, and there's a monk on the other end, and he's called Brother Simeon, and he's eighty-eight. We did the small ones first. He's asked for a minute.|Castle library,Clock works,Bakery,Honey stand,Greenhouse,Cave pool
race|The rock climbers|melina: They've come from all over, and they're up that rock like spiders, with a little bag of chalk. They say they'll have a hut on top by sunset. I did it in sandals. Zoe's sandals! Come on, legs!|melina:the climbers
rescue|The rope was from 1920|theodoros: They used the old rope. I did say. Well, I thought it. I'd taken a vow of silence that week.|L Bakery,Greenhouse,Cat terrace
side|The rock that nobody wanted|theodoros: There were twenty-four of us up here once, and every rock had its own. That one's still empty. They say that the man who tried it couldn't stand the quiet. It's only as wide as a room. It's a very good room.
mark|The Seventh House|theodoros: There are six left. I'd like there to be seven. I don't mind if nobody comes. Bakery in it, and a star observatory on the very top. I've been looking up my whole life. I'd like to see what at.|+Bakery;Star observatory ! => theodoros: Saturn has RINGS! Did everybody know that? I ran down and woke up the abbot. He said, "Yes, Theodoros." And then he put his shoes on, and he came up to look.

= ioannina | .37 | c3 | 0 | 0 | lake | south
tall|The lake in the morning|aris: You can't see it till ten. It's all just white. And then a boat comes out of it, and then a tree, and then a whole island, one thing at a time. I came here on holiday, to look at something that isn't blue. It's gone blue.
order|Silver hands|eleni: They make silver here as thin as lace. My wedding earrings are from that shop, and so's my mother's. I want a tailor, and a hat maker right on top of it. Somebody in this country's going to dress properly if it kills me.|Hat maker ^ Tailor
calm|The cave singers|spiros: There's a cave here with a ceiling like a cathedral, and there are four old men in it, and they're going to hold ONE note. No helmets, no drums. I don't understand it at all. I've got a lump in my throat. Quiet, please!
race|The wolves of the valley|nikos: There are WOLVES up there, and BEARS! And a man wants to build a place where you can sit in a glass box and look at them! But who's in the box? That's what I want to know! It's us! WE'RE in the box!|nikos:the glass box man
fixed|The island with eleven houses|stavros: It's a small boat, for a lake. I feel foolish. But there's an island, and it's got no name, and somebody's leaving it after fifty years. I've never seen anybody pack so slowly. I said that I don't wait. I waited.|Canal boat dock,Hat maker,Flower shop,Guitar shop,Cat terrace,Honey stand
rescue|The mist came in|aris: They were building, and the mist came in, and they kept going. They were only about a meter out. And then they were two.|R Hat maker,Tailor,Bakery
side|Under the old mosque's tree|dimitra: The pasha here kept a lion in the yard, and he had an argument with everybody, including his own feet. It's lovely and peaceful now. There's a patch under the plane tree. I've dug it. There's only one claw.
mark|The Morning House|aris: It's for ten o'clock, when it clears. I want them to open the shutters, all at the same time, and there it is. Tailor in it. And no blue! A flower shop, on the very top, and it can be any color that it likes.|+Tailor;Flower shop ! => aris: They opened them. And nobody said anything. And then this one old man said, "Is that where we live?" // eleni: And I said, "Put a coat on."

= corfu | .38 | c3 3,1 | 0 | 0 | bay | green
tall|Howzat!|spiros: The British left us three things: cricket, ginger beer, and a very silly walk. We play in the town square, and the ball lands in people's coffee. Six points for a cappuccino! I want to see the whole pitch. Somebody keeps stealing second base. I'm told that's another game.
order|Pots out of the window|eleni: At Easter, they throw big clay pots out of the window! Everybody! Full of water! It's for luck, they say. It's for when your husband's underneath, I say. A pottery studio, please, and a family flat a good way above it.|Family flat > Pottery studio
calm|Band practice|spiros: Forty men! And for once, they're all going to come in at the same time! It's the quiet bit. I've been working on the quiet bit since 1991. Kostas has got the cymbals. Kostas, no. Kostas. Look at me. NO.
race|The empress's villa|thalia: An empress built a villa here, to be sad in. She had forty-one statues, and a cook who did violet ice cream. Darling, that's how you do it. Now a hotel wants the hill next door. It's going to have a SWIM-UP BAR. We must save her.|thalia:the swim-up bar
fixed|The band's bus|spiros: Three bands, one bus. I said that it was a bad idea. They've taken everything out of it to look for a piccolo. It's been found. It was in the tuba.|Guitar shop,Jazz club,Hat maker,Pottery studio,Sandal maker,Opera stage,Coffee roaster
rescue|Good luck landed on it|eleni: It was a very big pot.|L Pottery studio,Honey stand,Hat maker
side|Next to the airport lake|stavros: There's a tiny church on a tiny island, and the planes come in right over the top of it, and everybody ducks. I duck, and I'm on a boat. There's a strip there. When you hear one coming, put down whatever you're holding.
mark|The Grandstand|spiros: I want everybody in the town to be able to see the band, and I want the band to be able to see the cricket, and I want nobody to be able to see Kostas. Guitar shop in it, and an open-air theater on the very top!|+Guitar shop;Open-air theater ! => spiros: We did the quiet bit. All forty. And it was so quiet! And then, right at the end, Kostas did it. ONE cymbal. And do you know, it was perfect. I've given him a medal. I've taken the other cymbal away.

= patras | .38 | c3 | 0 | 0 | bridges | south
tall|The longest bridge|stavros: They've built a bridge. It's three kilometers long. I used to take people across there on the boat, and now they drive over the top of me, and they wave. I want something taller than the bridge. I'm not upset. I'm just saying.
order|Carnival|thalia: Forty thousand people, in costume, and a chocolate war! Actual chocolate! They throw it! I need a tailor, and a bakery right underneath it, and I need about a kilo of it in my handbag.|Tailor ^ Bakery
calm|The treasure hunt|zoe: They do this giant treasure hunt before the carnival, and the whole town plays, and my team's on the last clue. It's, "Where the old man hears the sea." That's an old man. He's asleep. We've just got to wait till he wakes up.
race|The toll booth|stavros: They charge you thirteen euros to go over that bridge, and now they want to build a booth that's as tall as the bridge. For the thirteen euros! I did it for nine, and I told you a story. Full ahead!|stavros:the toll company
fixed|The third act|thalia: They burn the king of the carnival on a boat, on the last night, and we all sing, and we all cry, and then we've all got to clean up. It's the third act that nobody writes.|Haunted hotel,Dance studio,Tailor,Hat maker,Bakery,Roller coaster,Sandal maker
rescue|A chocolate foundation|eleni: It was the day after the chocolate war. And then it was a sunny day.|R Bakery,Tailor,Hat maker
side|The long pier|melina: I run out to the end of it and back before breakfast. There's an old man who fishes there, and every day I say, "How many?" and he says, "You frightened them." There's a square of concrete right at the end. He says that you can have it if I stop running.
mark|The Captain's Lighthouse|stavros: I'll be sixty soon. My son wants to do apps. I'd like to have a place by the water, where I can watch them all go over the bridge. Fishing hut in it. And a clock works on the very top. I like people to know when I'm leaving.|+Fishing hut;Clock works ! => stavros: My son came up. He looked at the sea for an hour. He didn't touch his phone. He said, "What time do we leave?" I said, "Six." I'd have waited, but I didn't have to.

= olympia | .39 | c3 | 0 | 0 | plaza | green
tall|The first race|melina: This is it. This is the actual track! They ran it in 776 BC, and a COOK won. He ran to the end, and everybody cheered, and then he went and made lunch. He's my hero. Everybody, line up. Toes behind the stone.
order|Training day|melina: I want a soccer field, and a cave pool somewhere under it. First you run, and then you jump in the cold water, and then you scream. And then you do it again. I've got eleven pupils. I HAD forty.|Soccer field > Cave pool
calm|Lighting the flame|thalia: They do it with a mirror. Just the sun, and a mirror, and a girl in a white dress. It's the best bit of lighting in the world, and nobody's touched a switch. I played the girl, in 1988. There's a cloud. It's going. Nobody cast a shadow.
race|The cook's revenge|eleni: A COOK won it, did he? Well, then. There's a chef over there from the television, and he says that he's putting up a tower, and he's going to do it with foam. FOAM! On a plate! Hold my bag. Hold both of my bags.|eleni:the television chef
fixed|The hall of the winners|dimitra: They didn't get gold. They got a wreath of leaves, and free dinners for life. And they could put up a statue, if they'd been good. There was a row of statues for the ones who'd cheated, too. That row's longer. We've got to move them both.|Soccer field,Sandal maker,Castle hall,Pottery studio,Honey stand,Star observatory,Flower shop
rescue|The pillars lay down|dimitra: There was an earthquake, and all the pillars of the temple went over in a row, like sliced bread. They're still there. And somebody's built on the crust.|L Pottery studio,Sandal maker,Honey stand
side|Where the olive tree was|katerina: They cut the winners' wreaths from one tree, with a golden knife. My bees have found it. I'm not allowed to say so. Well, it's ONE of them. There's a bit of grass beside it, and the sign says to keep off. They mean feet.
mark|The Winner's House|melina: I want everybody who finishes LAST to get a room in it. The winners have got their leaves. Sandal maker in it, and a soccer field on the very top, so nobody can say that it's downhill.|+Sandal maker;Soccer field ! => melina: We had a race, and Father Theodoros came last! In his robes! And he got the best room! // theodoros: I stopped to look at a tortoise. // nikos: The tortoise came second last!

= kalamata | .40 | c3 | 0 | 0 | cove | south
tall|An olive has a face|katerina: That's a Kalamata olive. It's a proper one. It's got a point on it, like a little nose. I don't trust a round olive. My family's trees are a thousand years old, and they've met everybody. Build up over the top of them, and don't step on the roots.
order|First press|katerina: You get one go at it, in November, and it comes out so green that it stings. I want an olive grove, and a fancy restaurant right underneath it. Bread. Oil. Salt. And then nobody's to speak to me for a minute.|Olive grove ^ Fancy restaurant
calm|The handkerchief dance|manolis: This dance is from HERE! The first man holds the handkerchief, and he leans back, and he goes all the way down to the floor, and there's only the handkerchief holding him! It's my COUSIN holding the handkerchief! I've made a mistake!
race|The round olives|katerina: They've come from a factory, and they're all round, and they're all the same, and they've been dyed BLACK. They were GREEN! I can see the green! They're going to put up a tower shaped like a can. I feel quite faint. Go!|katerina:the can people
fixed|Harvest home|eleni: Everybody comes back for the olives. The ones in Athens, the one in Australia, the one who's a dentist. They sleep on the floor. So everything that was ON the floor's got to go somewhere, and it's only for a week. It's always only for a week.|Olive grove,Family flat,Honey stand,Guitar shop,Cat terrace,Grandma's parlor,Dentist
rescue|They shook the wrong one|nikos: You hit the tree with a big stick, and the olives fall off! And they gave ME a stick! And I hit everything!|R Honey stand,Family flat,Cat terrace
side|The stone tower coast|dimitra: Down there, every family had its own tower, and they shot at each other out of the windows. For two hundred years! They'd stop for the harvest, and then they'd start again. There's a gap between two of them. They've both promised.
mark|The Table|eleni: You know what I want. I want a table, and I want everybody at it. Voula, too. All right. VOULA, TOO. Olive grove in it, and grandma's parlor on the very top. And bring a chair.|+Olive grove;Grandma's parlor ! => eleni: She put nutmeg in it, and I had a piece. I had two pieces. I didn't say anything. She knows. // stavros: I've brought another boat. It's just chairs.

= nafplio | .41 | c3 3,1 | 0 | 0 | fort | south
tall|Nine hundred and ninety-nine steps|melina: There's a fortress up there, and there are nine hundred and ninety-nine steps, and I do it before my coffee. They say there was a thousandth one, and a horse broke it. Everybody's come to see the last building. They're all coming up the steps. I can hear Spiros from here.
order|The prettiest balcony|zoe: I've made a pair for everybody. Stavros is a forty-six. Eleni's a thirty-four, and she says that they're too tight, and they're not. I want a sandal maker, and a blue rooftop right on top of it. And he's going to ask me something up there. He's hidden it in an umbrella.|Blue rooftop ^ Sandal maker
calm|The umbrella|nikos: He's opening it! He's down on his knee! There's nothing in it! Oh, it's fallen out! It's rolling! It's going down the steps! There are nine hundred and ninety-nine of them! Nobody move! NOBODY MOVE! Petros has got it!
fixed|One last boat|stavros: They've all sent something for the last job. I didn't charge them. Don't tell them that I said so. That's honey. That's a goat. That's from Voula, it smells of nutmeg. Sign here. Here, too.|Honey stand,Blue rooftop,Sandal maker,Pottery studio,Cat terrace,Open-air theater,Fishing hut
rescue|The thousandth step|dimitra: I've found it. The thousandth step. It's under that. It's the reason for that.|L Sandal maker,Honey stand,Tailor
race|Mercer buys a myth|mercer: I've bought a horse. It's wooden, and it's very big, and the fellow says that it's full of builders. I can hear them in there. They've been very quiet since I paid. // dimitra: Oh, no. Oh, that's wonderful.|mercer
side|The castle in the water|aris: There's a little fort in the middle of the bay, and it's got nothing around it but sea. The hangman used to live there, because nobody in the town would have him for dinner. Eleni's taken him some. He's been dead for a hundred years. She left it on the step.
mark|The House at the End of the Steps|thalia: It's the last act, darlings. Everybody's on, and nobody dies. Honey stand in it, and an open-air theater on the very top. And when the lights go down, I want you to take a bow. You. Yes! They're standing up!|+Honey stand;Open-air theater ! => zoe: I said yes! It had a tooth mark on it, but I said yes! // dolores: I cried all over my hard hat. That's thirteen countries. Next it's Cairo. There's sand, and there's wind, and when the two of them get together, you won't be able to see how far you're leaning.
`};

// the towers in a level get taller and the goals get harder with the city's number (e) and the kind of job
const TS_SHAPE = {tall: [0, 0], order: [.04, 2], calm: [.03, 0], fixed: [.1, 0], rescue: [.09, 8], race: [.1, 7], side: [.22, 3], mark: [.13, 22]};
function tsRead(land, text){
  let c = null, cliff = 0, tip = 0, E, W, lean, soft, n = 0; const P = s => s.split('|').map(x => x.trim()), talk = s => s.split(' // ').map(x => { const i = x.indexOf(': '); return [x.slice(0, i).trim(), x.slice(i + 2).trim()]; });
  for (const line of text.replace(/'/g, '’').split('\n')){
    if (!line.trim()) continue; const a = P(line.slice(line[0] === '=' || line[0] === '@' ? 1 : 0));
    if (line[0] === '='){ cliff = 0; a[2] = a[2].replace(/l(-?[\d.]+),([\d.]+) ?/, (_, x, y) => { cliff = +x; tip = +y; return ''; }); c = a[0]; n++; E = +a[1]; W = !a[2] || a[2] === '-' ? [] : a[2].split(' ').map(x => [{s: 'snow', k: 'sink', d: 'drum', f: 'fog', p: 'picky', h: 'fest', g: 'plan', n: 'slim', i: 'ice', c: 'ferry'}[x[0]] || 'wind', ...x.replace(/^[a-z]/, '').split(',').map(Number)]); lean = +a[3] || 0; soft = +a[4] || 0; TS_LEVELS[c] = []; TS_LOOK[c] = [a[5], a[6]]; continue; }
    if (line[0] === '@'){ const i = a[0].indexOf(' '); TS_WHO[a[0].slice(0, i)] = [a[0].slice(i + 1), ...a.slice(1)]; continue; }
    const [kind, name, said, more = ''] = a, [say, after] = said.split(' => '), [what, after2] = more.split('=>').map(x => x.trim()), i = TS_LEVELS[c].length, s = TS_SHAPE[kind], T = Math.round((26 + E * 26) / 1) + s[1], way = (i + n) % 2 ? 1 : -1, L = {kind, e: +(E + s[0]).toFixed(3), n: name, say: talk(say), job: {}, stars: []};
    if (kind !== 'fixed') L.job.tall = T; if (kind === 'calm') L.job.calm = 1; if (kind === 'rescue') L.job.level = 1.2;
    if (['order', 'mark'].includes(kind) || kind === 'side' && what) L.job.order = what.split(';').map(x => x.trim()).map(x => x[0] === '+' ? ['has', x.slice(1).trim()] : x.endsWith('!') ? ['top', x.slice(0, -1).trim()] : x.includes('^') ? ['on', ...x.split('^').map(y => y.trim())] : ['above', ...x.split('>').map(y => y.trim())]);
    if (kind === 'fixed') L.fixed = what.split(',').map(x => x.trim());
    if (kind === 'rescue'){ const d = what[0] === 'L' ? -1 : 1; L.start = what.slice(2).split(',').map((x, k) => [x.trim(), d * [1.8, 3.4, 4.6][k]]); L.lean = d * 3.9; }
    if (kind === 'race'){ const [who, nm] = what.split(':'); L.rival = {who: who.trim(), ...(nm ? {n: nm.trim()} : {}), acc: .79 + E * .08, hand: .112}; }
    if (cliff) L.ledge = {side: Math.sign(cliff), room: Math.abs(cliff), tip: +(tip * (kind === 'side' ? 1.15 : kind === 'calm' ? .85 : kind === 'rescue' ? .75 : kind === 'mark' ? .88 : 1)).toFixed(2)};
    for (const [what, every, f] of W) L[what] = {every: kind === 'side' ? (what === 'fog' ? 2 : what === 'picky' || what === 'slim' || what === 'ice' || what === 'ferry' ? every : what === 'plan' ? 2 : 1) : every, ...(f ? {f: +(f * (kind === 'calm' ? .85 : kind === 'side' ? .9 : 1)).toFixed(2)} : {})}; if (soft) L.soft = kind === 'side' ? soft + .1 : soft; if (lean && !L.start) L.lean = lean * way; if (kind === 'side') L.lean = (lean + 1.4) * way;
    L.stars = {tall: [['slip'], ['smart', 1]], order: [['smart', 1], ['tall', T + 10]], calm: [['steady'], [i % 2 ? 'slip' : 'smart', 1]], fixed: [['smart', 1], ['steady']], rescue: [['slip'], ['few', 4]], race: [['slip'], ['smart', 1]], side: [['smart', 0], i % 2 || n % 2 ? ['steady'] : ['tall', T + 10]], mark: [['smart', 1], ['tall', T + 9]]}[kind];
    if (L.fest){ const up = n => Math.round(n * 1.2); if (L.job.tall) L.job.tall = up(L.job.tall); L.stars = L.stars.map(x => x[0] === 'tall' ? ['tall', up(x[1])] : x); }
    const end = after || after2; if (end) L.after = talk(end); TS_LEVELS[c].push(L);
  }
}
const TS_LOOK = {};   // what each city looks like: [its street, its ground]
for (const k in TS_TEXT) tsRead(k, TS_TEXT[k]);
// what's built, in the order you go through it
const TS_CITIES = TS_LANDS.flatMap(l => l.cities.filter(c => TS_LEVELS[c.id]).map(c => c.id));
if (typeof module !== 'undefined') module.exports = {TS_TEXT, TS_LOOK, TS_CITIES};
