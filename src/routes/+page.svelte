<script lang="ts">
  import { Banner } from "flowbite-svelte";
  import { BullhornSolid } from "flowbite-svelte-icons";
</script>

<p>Some page.</p>
<Banner class="absolute">
  <p class="me-8 flex items-center text-sm font-normal text-gray-500 md:me-0 dark:text-gray-400">
    <span class="me-3 inline-flex rounded-full bg-gray-200 p-1 dark:bg-gray-600">
      <BullhornSolid class="h-3 w-3 text-gray-500 dark:text-gray-400" />
    </span>
    <span>
    This is a banner. Click the X.
    </span>
  </p>
</Banner>