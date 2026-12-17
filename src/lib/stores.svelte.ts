// Search term to be passed from the landing page to the Search page
//export const searchRequest =
//    $state({ query: null,
//             ignore: false });
export const searchRequest =
    $state<{ query: string | null; ignore: boolean }>({ query: null, ignore: false });
