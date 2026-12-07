<script lang="ts">
	import * as Carousel from '#lib/components/ui/carousel/index.js';
</script>

<div class="mx-auto max-w-xl">
	<Carousel.Root>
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
