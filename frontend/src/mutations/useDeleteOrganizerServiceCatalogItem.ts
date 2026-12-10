import {useMutation, useQueryClient} from "@tanstack/react-query";
import {IdParam} from "../types.ts";
import {ServiceCatalogCategory, serviceCatalogClient} from "../api/service-catalog.client.ts";
import {GET_ORGANIZER_SERVICE_CATALOG_QUERY_KEY} from "../queries/useGetOrganizerServiceCatalog.ts";

export const useDeleteOrganizerServiceCatalogItem = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({organizerId, category, itemId}: {
            organizerId: IdParam;
            category: ServiceCatalogCategory;
            itemId: IdParam;
        }) => serviceCatalogClient.delete(organizerId, category, itemId),
        onSuccess: (_, variables) => queryClient.invalidateQueries({
            queryKey: [GET_ORGANIZER_SERVICE_CATALOG_QUERY_KEY, variables.organizerId, variables.category],
        }),
    });
};
