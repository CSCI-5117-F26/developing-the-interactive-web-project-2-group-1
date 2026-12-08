<script lang="ts">
	import * as Carousel from '#lib/components/ui/carousel/index.js';
	import Autoplay from 'embla-carousel-autoplay';
</script>

<div class="mx-auto max-w-xl">
	<!-- autoplay code stolen from https://reui.io/components/carousel/c-carousel-5 -->
	<Carousel.Root
		plugins={[Autoplay({ delay: 2500, stopOnInteraction: false })]}
		opts={{ loop: true }}
	>
		<Carousel.Content>
			<Carousel.Item>
				<img src="slideshow/01.jpg" class="aspect-video w-full rounded-lg object-cover" />
			</Carousel.Item>
			<Carousel.Item>
				<img src="slideshow/02.jpg" class="aspect-video w-full rounded-lg object-cover" />
			</Carousel.Item>
			<Carousel.Item>
				<img src="slideshow/03.jpg" class="aspect-video w-full rounded-lg object-cover" />
			</Carousel.Item>
		</Carousel.Content>
		<Carousel.Previous />
		<Carousel.Next />
	</Carousel.Root>
</div>
