<script>
	import SplashCarousel from '#lib/components/SplashCarousel.svelte';
	import CaretDoubleDownIcon from 'phosphor-svelte/lib/CaretDoubleDownIcon';
	import LoginForm from '#lib/components/login-form.svelte';
	import SignupForm from '#lib/components/signup-form.svelte';
</script>

<svelte:head>
	<title>Stubd</title>
</svelte:head>

<div class="fixed inset-0 bg-black bg-[url(/concert-bg.jpg)] bg-cover bg-center"></div>

<section class="relative flex min-h-dvh flex-col pb-32">
	<div class="relative flex flex-col justify-center bg-background/75 p-5 text-center">
		<h1 class="font-display text-6xl">Stubd</h1>
		<p class="mt-4 text-lg">Your ticket to great memories</p>
	</div>

	<div class="relative m-auto w-2/3 max-w-sm opacity-90">
		<LoginForm />
	</div>

	<div class="absolute inset-x-0 bottom-4 flex animate-bounce justify-center">
		<a href="#carousel" class="flex flex-col items-center">
			<span>Or Get Started!</span>
			<CaretDoubleDownIcon class="size-13" />
		</a>
	</div>
</section>

<section
	id="carousel"
	class="relative mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center bg-background/50"
>
	<div class="mb-17 w-full max-w-xl px-4 text-center">
		<p>
			With just a scan of a ticket, relive your most cherished musical experiences. See the setlist,
			connect to your music!
		</p>
	</div>
	<div class="w-full px-17">
		<SplashCarousel />
	</div>

	<div class="absolute inset-x-0 bottom-4 flex animate-bounce justify-center">
		<a href="#final" class="flex flex-col items-center text-white">
			<CaretDoubleDownIcon class="size-13" />
		</a>
	</div>
</section>

<section
	id="final"
	class="relative mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center bg-background/50"
>
	<div class="mb-16 w-full max-w-xl px-4 text-center">
		<p>Membership is free. What are you waiting for? Sign Up!</p>
	</div>
	<div class="w-2/3 max-w-sm opacity-90">
		<SignupForm />
	</div>
</section>
