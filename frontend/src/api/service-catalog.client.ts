import {api} from "./client.ts";
import {GenericDataResponse, IdParam} from "../types.ts";

export type ServiceCatalogCategory = "studio-music" | "sigapro-eo" | "sigamerch" | "sigma-bwx" | "area-tiga";

export type ServiceCatalogItem = {
    id: IdParam;
    organizer_id: IdParam;
    service_category: ServiceCatalogCategory;
    name: string;
    category: string | null;
    description: string | null;
    price: number;
    unit: string;
    available: boolean;
    details: string | null;
    image_url: string | null;
    metadata: Record<string, string | number | null>;
};

export type ServiceCatalogPayload = Omit<ServiceCatalogItem, "id" | "organizer_id" | "service_category" | "image_url"> & {
    image?: File | null;
};

const pathFor = (organizerId: IdParam, category: ServiceCatalogCategory) =>
    `organizers/${organizerId}/services/${category}`;

export const serviceCatalogClient = {
        all: async (organizerId: IdParam, category: ServiceCatalogCategory): Promise<GenericDataResponse<ServiceCatalogItem[]>> => {
        const response = await api.get<GenericDataResponse<ServiceCatalogItem[]>>(pathFor(organizerId, category));
        return response.data;
    },


    save: async (organizerId: IdParam, category: ServiceCatalogCategory, payload: ServiceCatalogPayload, itemId?: IdParam) => {
        const path = pathFor(organizerId, category) + (itemId ? `/${itemId}` : "");
        const {image, ...fields} = payload;
        const normalizedFields = {
            ...fields,
            name: fields.name.trim(),
            unit: fields.unit.trim() || "paket",
        };
        const body = image ? new FormData() : normalizedFields;

        if (image && body instanceof FormData) {
            Object.entries(normalizedFields).forEach(([key, value]) => {
                if (key === "metadata" && value && typeof value === "object") {
                    Object.entries(value).forEach(([metadataKey, metadataValue]) => {
                        body.append(`metadata[${metadataKey}]`, String(metadataValue ?? ""));
                    });
                    return;
                }
                if (value !== null && value !== undefined) {
                    body.append(key, key === "available" ? (value ? "1" : "0") : String(value));
                }
            });
            body.append("image", image);
        }

        const response = await api.post<GenericDataResponse<ServiceCatalogItem>>(path, body, {
            headers: image ? {"Content-Type": "multipart/form-data"} : undefined,
        });
        return response.data;
    },

    delete: async (organizerId: IdParam, category: ServiceCatalogCategory, itemId: IdParam) => {
        await api.delete(`${pathFor(organizerId, category)}/${itemId}`);
    },
};
