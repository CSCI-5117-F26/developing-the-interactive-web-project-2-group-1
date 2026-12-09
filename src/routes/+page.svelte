<script>
	import Button from '#lib/components/ui/button/button.svelte';
	import SplashCarousel from '#lib/components/SplashCarousel.svelte';
	import ChevronsDown from '@lucide/svelte/icons/chevrons-down';
	import LoginForm from '#lib/components/login-form.svelte';
	import SignupForm from '#lib/components/signup-form.svelte';
</script>

<div class="fixed inset-0 bg-black bg-[url(/concert-bg.jpg)] bg-cover bg-center"></div>

<section class="relative flex flex-col min-h-dvh pb-32">
	<div class="relative flex flex-col justify-center bg-background/75 p-5 text-center">
		<h1 class="text-4xl font-bold">Concert Journal</h1>
		<p class="mt-4 text-lg">Your ticket to great memories</p>
	</div>

<div class="relative m-auto w-2/3 max-w-sm opacity-90">
<LoginForm />
</div>

	<div class="absolute inset-x-0 bottom-4 flex justify-center animate-bounce">
		<a href="#carousel" class="flex flex-col items-center">
		<span>Or Get Started!</span>
			<ChevronsDown class="size-13" />
		</a>
	</div>	

</section>

<section id="carousel" class="w-full max-w-xl mx-auto relative flex flex-col min-h-dvh items-center justify-center bg-background/50">
	<div class="w-full max-w-xl text-center mb-17 px-4">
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

<section id="final" class="w-full max-w-xl mx-auto relative flex flex-col min-h-dvh items-center justify-center bg-background/50">
	<div class="w-full max-w-xl text-center mb-16 px-4">
		<p>Membership is free. What are you waiting for? Sign Up!</p>
	</div>
<div class="w-2/3 max-w-sm opacity-90">
<SignupForm />
</div>

</section>