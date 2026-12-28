<script lang="ts">
	// Describes what the app does today. Update it, including the date, together with any change to
	// what is stored (schema.ts, storage.ts, pictures.ts, downloads.ts, cookies, browser storage), who can see it
	// (albums.ts, conflicts.ts), what is sent (mail.ts, external links) or what deletion removes
	// (deletePhotos, deleteAlbum). The seven days come from the nginx logrotate rule in the server's
	// NixOS config: six daily archives plus the current log.
	import {
		LOGIN_CODE_LENGTH,
		MAGIC_LINK_TTL_MS,
		PICTURE_PX,
		PREVIEW_MAX_PX,
		RIZINOS_LOGIN_TTL_MS,
		SESSION_TTL_MS,
		THUMBNAIL_MAX_PX
	} from '#lib/constants.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const linkMinutes = MAGIC_LINK_TTL_MS / 60_000;
	const rizinosMinutes = RIZINOS_LOGIN_TTL_MS / 60_000;
	const sessionDays = SESSION_TTL_MS / 86_400_000;
</script>

<svelte:head>
	<title>Privacy · Yangle</title>
	<meta
		name="description"
		content="What Yangle stores about you and your photos, who can see it and which rights you have."
	/>
</svelte:head>

<h1>Privacy</h1>
<p class="text-sm text-base-content/60">Last updated: 28 December 2026</p>

<h2>In short</h2>
<ul>
	<li>Yangle stores your email address and the photos you upload on a server I run myself.</li>
	<li>Only the members of an album can open its photos in the app.</li>
	<li>
		Photos are kept exactly as uploaded, including hidden details such as the place where they were
		taken. Everyone in the album can see those too.
	</li>
	<li>There is no advertising, no analytics and no tracking.</li>
	<li>Some data is not deleted automatically. The section on deletion says which.</li>
</ul>

<h2>Who is responsible</h2>
<address>
	{data.contact.name}<br />
	<a href="mailto:{data.contact.email}">{data.contact.email}</a>
</address>

<h2>Your account</h2>
<p>
	Your account consists of your email address, a display name and the date it was created. The
	display name starts as the part of your address before the "@", and you can change it in your
	profile. There is no password.
</p>
<p>
	You can add a profile picture, but you do not have to. Your browser cuts the part you choose out
	of the photo and sends only that, without details such as the place. The server stores it as an
	image of {PICTURE_PX} by {PICTURE_PX} pixels until you replace or remove it in your profile.
</p>
<p>
	To sign in, you enter your email address and receive a link and a {LOGIN_CODE_LENGTH}-digit code.
	Both work once and expire after {linkMinutes} minutes. For each request, the server stores the address,
	the link and code, the time, the number of wrong attempts, when it was used and the page you wanted
	to open. This also happens if you never finish signing in.
</p>
<p>
	For each sign-in, the server stores a session with your address, its start and its end after
	{sessionDays} days. Logging out deletes the session, and "Log out on all devices" in your profile deletes
	all of them.
</p>
<p>
	This is needed to provide the app to you. The legal basis is Art. 6(1)(b) GDPR. Without an email
	address you cannot use Yangle.
</p>

<h2>Login with RizinOS</h2>
<p>
	If the sign-in page offers it, you can sign in with an account at RizinOS instead of an email.
	This is your choice, and nothing is exchanged with RizinOS unless you press one of its buttons.
	Your browser then goes to RizinOS, which learns that you want to use Yangle and asks for your
	approval. For what happens there, the
	<a href="https://rizinos.com/privacy" rel="noopener noreferrer">privacy policy of RizinOS</a> applies.
</p>
<p>
	Yangle receives the ID of your RizinOS account and permission to read your name, username and
	email address there. It reads them only when you sign in with a RizinOS account that is not
	connected yet. If Yangle already has an account with that email address, RizinOS is connected to
	it, and none of them are stored. Otherwise the server creates an account and stores the email
	address and the name, which becomes your display name. For every connected account, the server
	stores the RizinOS ID and the time of the connection. You can disconnect RizinOS in your profile,
	which deletes both.
</p>
<p>
	While you are signing in this way, the server also stores random values that protect the sign-in,
	the page you wanted to open and, if you connect RizinOS to your account, your email address. They
	are deleted when you come back. If you do not, they expire after {rizinosMinutes} minutes and are deleted
	the next time somebody uses this login.
</p>
<p>The legal basis is Art. 6(1)(b) GDPR.</p>

<h2>If someone invited you</h2>
<p>
	The owner of an album can share it by entering your email address. Yangle then creates an account
	for that address, stores your role in the album and sends you an email, even if you have never
	used Yangle. In that case I have your address from the owner of the album.
</p>
<p>
	The legal basis is Art. 6(1)(f) GDPR: the legitimate interest of the owner in sharing the album
	with you, and mine in making that possible. If you do not want this, write to me.
</p>

<h2>Emails</h2>
<p>
	Yangle sends sign-in emails and a notice when an album is shared with you. The notice contains the
	name of the album and the display name of its owner. These emails pass through the mail server
	that I use for sending, which may be run by an email provider on my behalf, and then reach your
	own email provider. There is no newsletter.
</p>

<h2>Photos</h2>
<p>For each photo you upload, the server stores:</p>
<ul>
	<li>
		the original file, unchanged. It includes all details your camera or phone saved in it, such as
		the date, the device and the place.
	</li>
	<li>
		two smaller copies for display, at most {PREVIEW_MAX_PX} and {THUMBNAIL_MAX_PX} pixels in size, and
		for some formats an additional JPEG copy
	</li>
	<li>
		the file name (and other names under which the same photo was uploaded), dimensions, file size,
		upload time and the email address of the person who uploaded it
	</li>
	<li>the time and the coordinates of the place where it was taken, if the file contains them</li>
	<li>
		a checksum and a short fingerprint of the image. They are used to recognise files that were
		uploaded twice and to group nearly identical shots. There is no face recognition.
	</li>
</ul>
<p>
	If you do not want to share the place, remove it from the photo before uploading, or turn off
	location for your camera.
</p>
<p>
	The server also stores the album with its name, owner and settings, your decision on each photo
	(keep, favorite or discard) with the time, and which photos you downloaded and when. A download
	creates a ZIP file on the server, which only you can fetch while you are a member of the album.
</p>
<p>
	For users, the legal basis is Art. 6(1)(b) GDPR. For people who appear in the photos, it is Art.
	6(1)(f) GDPR: the legitimate interest in sorting and sharing private photos. If you are in a photo
	and do not agree, contact the person who uploaded it or me.
</p>

<h2>Who can see what</h2>
<ul>
	<li>
		<strong>All members of an album</strong> can see and download all its photos, including the originals
		with all details, the time and the place. They also see the display names of the album's owner and
		of the person who uploaded each photo.
	</li>
	<li>
		<strong>Your profile picture</strong> can be seen by everyone who is in an album with you.
	</li>
	<li>
		<strong>Contributors and the owner</strong> can add photos and permanently delete any photo of the
		album.
	</li>
	<li>
		<strong>The owner</strong> can also see the display names, email addresses and roles of all members,
		change the roles, and add or remove members.
	</li>
	<li>
		<strong>Decisions</strong> are normally visible only to you. If the owner chooses "One result for
		all", all members see who decided what, with display names, on photos where everyone has decided and
		you disagree. They also see how many photos each member still has to sort. Your decisions then also
		include those you made before.
	</li>
	<li>
		<strong>Invite links:</strong> anyone who has the link can see the name of the album and the display
		name of its owner, even without signing in. After signing in with any email address, they can join
		the album. The link works until the owner turns it off. People who have already joined stay members.
	</li>
	<li>
		<strong>I</strong>, as the operator of the server, can technically access all stored data. The
		photos are not end-to-end encrypted.
	</li>
</ul>
<p>Members can keep copies of what they download. Yangle cannot delete those.</p>

<h2>Cookies and storage in your browser</h2>
<ul>
	<li>
		A cookie named "session" keeps you signed in for {sessionDays} days or until you log out. It is only
		set when you sign in.
	</li>
	<li>
		If you use the login with RizinOS, a cookie named "rizinos_login" connects your way there and
		back. It is deleted when you return, or after {rizinosMinutes} minutes.
	</li>
	<li>
		Until you close the tab, the browser remembers technical details of your visit, such as the
		scroll position.
	</li>
	<li>
		Your browser may keep photos and profile pictures you have viewed in its cache for up to a year,
		so that they load faster. They can remain there after you log out. On a shared device, clear the
		browser data for this website.
	</li>
</ul>
<p>
	All of this serves only the functions you use, so it needs no consent under § 25(2) no. 2 TDDDG.
</p>

<h2>Other services</h2>
<p>
	The pages load nothing from other companies, such as fonts or scripts. If a photo contains a
	place, its details show a link to OpenStreetMap. Only when you open that link does your browser
	send the coordinates and your IP address to OpenStreetMap, whose own privacy policy then applies.
</p>

<h2>Server and logs</h2>
<p>
	I run the server myself, and it is located in Germany. The connection to it is encrypted. The web
	server logs each request: IP address, date and time, the requested address, the status and size of
	the response, the referring page and the browser identification, if your browser sends them. The
	requested address can contain a sign-in or invite link, or the one-time code of a login with
	RizinOS. These logs are deleted after seven days at most.
</p>
<p>
	Error messages go to the system log. They can contain the IP address and the requested address, or
	your email address if an email could not be sent. That log has no fixed period. When it reaches
	its size limit, the oldest entries are removed first.
</p>
<p>
	The logs are used to keep the server running and to detect errors and attacks. That is a
	legitimate interest under Art. 6(1)(f) GDPR.
</p>

<h2>What is deleted, and what is not</h2>
<ul>
	<li>
		<strong>Discarding a photo</strong> while sorting only saves your decision. The photo stays in the
		album.
	</li>
	<li>
		<strong>Deleting a photo permanently</strong> removes the original, its smaller copies, its details
		and everyone's decisions on it. If somebody uploaded exactly the same file to another album, the original
		and its copies stay on the server for that album until the photo is deleted there too.
	</li>
	<li>
		<strong>Deleting an album</strong> does this for all its photos and also removes the album, its member
		list and its invite link.
	</li>
	<li>
		<strong>Removing a member</strong> ends their access. Their account, their decisions and the photos
		they uploaded stay.
	</li>
	<li>
		<strong>Replacing or removing your profile picture</strong> deletes the previous one from the server.
	</li>
	<li>
		<strong>ZIP files</strong> created for downloads stay on the server, even after the photos or the
		album are deleted.
	</li>
	<li>
		<strong>Accounts, sign-in requests and expired sessions</strong> are not deleted automatically, and
		the app has no button for deleting an account.
	</li>
	<li>
		<strong>Copies of the database</strong> are made when I update the app. They contain no photos, but
		can still contain details that were deleted later, such as addresses and file names. They stay on
		the server until I remove them. During the update, a copy is also processed on my own computer.
	</li>
</ul>
<p>
	To have your account or any of this data deleted, send me an email. Otherwise I keep the data for
	as long as it is needed to provide the app.
</p>

<h2>If you write to me</h2>
<p>
	I use your address and message to answer you, and delete them when they are no longer needed. The
	legal basis is my legitimate interest in replying, Art. 6(1)(f) GDPR.
</p>

<h2>Your rights</h2>
<p>
	Under the GDPR you have the right to access, correct and delete your data, to restrict its
	processing and to data portability, where the legal requirements are met. An email is enough.
</p>
<p>
	<strong>
		You can object at any time, on grounds relating to your particular situation, to processing that
		is based on a legitimate interest (Art. 21 GDPR).
	</strong>
</p>
<p>
	You can also complain to a data protection authority, for example the
	<a href="https://www.ldi.nrw.de/" rel="noopener noreferrer"
		>State Commissioner for Data Protection and Freedom of Information of North Rhine-Westphalia</a
	>.
</p>
<p>There is no automated decision-making and no profiling.</p>
