<script>
	import Button from "#lib/components/ui/button/button.svelte";

</script>
<section class="relative min-h-dvh bg-black">
	<div
		class="absolute inset-0 bg-[url(/concert-bg.jpg)] bg-cover bg-center"
	></div>

	<div class="relative flex flex-col justify-center text-center bg-black/75 text-white p-10">
		<h1 class="text-6xl font-bold">Concert Journal</h1>
		<p class="mt-4 text-2xl">Your ticket to great memories</p>
	</div>

    <Button href="/login" size="lg" variant="outline" class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">Get Started</Button>
</section>