import {useMutation, useQueryClient} from "@tanstack/react-query";
import {IdParam} from "../types.ts";
import {ServiceCatalogCategory, ServiceCatalogPayload, serviceCatalogClient} from "../api/service-catalog.client.ts";
import {GET_ORGANIZER_SERVICE_CATALOG_QUERY_KEY} from "../queries/useGetOrganizerServiceCatalog.ts";

export const useSaveOrganizerServiceCatalogItem = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({organizerId, category, payload, itemId}: {
            organizerId: IdParam;
            category: ServiceCatalogCategory;
            payload: ServiceCatalogPayload;
            itemId?: IdParam;
        }) => serviceCatalogClient.save(organizerId, category, payload, itemId),
        onSuccess: (_, variables) => queryClient.invalidateQueries({
            queryKey: [GET_ORGANIZER_SERVICE_CATALOG_QUERY_KEY, variables.organizerId, variables.category],
        }),
    });
};
