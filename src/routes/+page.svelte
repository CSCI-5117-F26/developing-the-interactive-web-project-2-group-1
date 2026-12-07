<script>
	import Button from '#lib/components/ui/button/button.svelte';
	import SplashCarousel from '#lib/components/SplashCarousel.svelte';
	import ChevronsDown from '@lucide/svelte/icons/chevrons-down';
</script>

<div class="fixed inset-0 bg-black bg-[url(/concert-bg.jpg)] bg-cover bg-center"></div>

<!-- Screen 1 -->
<section class="relative min-h-dvh">
	<div class="relative flex flex-col justify-center bg-black/75 p-5 text-center text-white">
		<h1 class="text-6xl font-bold">Concert Journal</h1>
		<p class="mt-4 text-2xl">Your ticket to great memories</p>
	</div>

	<Button
		href="/login"
		size="lg"
		variant="outline"
		class="w-1/4 absolute inset-0 m-auto"	
	>
		Login
	</Button>

	<div class="absolute inset-x-0 bottom-4 flex justify-center animate-bounce">
		<a href="#carousel" class="flex flex-col items-center text-white">
		<span>Or Get Started!</span>
			<ChevronsDown class="size-13" />
		</a>
	</div>	

</section>

<section id="carousel" class="w-full max-w-xl mx-auto relative flex flex-col min-h-dvh items-center justify-center bg-black/50">
	<div class="w-full max-w-xl text-center text-white mb-17 px-4">
		<p>With just a scan of a ticket, relive your most cherished musical experiences. See the setlist, connect to your music!</p>
	</div>
	<div class="w-full px-17">
		<SplashCarousel />
	</div>

	<div class="absolute inset-x-0 bottom-4 flex justify-center animate-bounce">
		<a href="#final" class="flex flex-col items-center text-white">
			<ChevronsDown class="size-13" />
		</a>
	</div>
</section>

<section id="final" class="w-full max-w-xl mx-auto relative flex flex-col min-h-dvh items-center justify-center bg-black/50">
	<div class="w-full max-w-xl text-center text-white mb-16 px-4">
		<p>Membership is free. What are you waiting for? Sign Up!</p>
	</div>
	<div class="w-full text-center">
			<Button
		href="/signup"
		size="lg"
		variant="outline">Sign Up
	</Button>
	</div>

</section>