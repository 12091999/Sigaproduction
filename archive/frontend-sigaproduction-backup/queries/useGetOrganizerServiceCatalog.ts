import {useQuery} from "@tanstack/react-query";
import {IdParam} from "../types.ts";
import {ServiceCatalogCategory, serviceCatalogClient} from "../api/service-catalog.client.ts";

export const GET_ORGANIZER_SERVICE_CATALOG_QUERY_KEY = "getOrganizerServiceCatalog";

export const useGetOrganizerServiceCatalog = (organizerId: IdParam, category: ServiceCatalogCategory) =>
    useQuery({
        queryKey: [GET_ORGANIZER_SERVICE_CATALOG_QUERY_KEY, organizerId, category],
        queryFn: () => serviceCatalogClient.all(organizerId, category),
        enabled: organizerId !== undefined && organizerId !== null,
    });
