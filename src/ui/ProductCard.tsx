"use client";
import { useState } from "react";
import Image from "next/image";
import {
  Dialog,
  DialogPanel,
  Transition,
  TransitionChild
} from "@headlessui/react";
import { SocialEmbed } from "@/ui/SocialEmbed";

interface ProductItem {
  _id?: number | string;
  id?: string;
  name?: string;
  images: string[];
  social_post_url?: string | null;
  [key: string]: any;
}

interface Props {
  item: ProductItem;
}

const ProductCard = ({ item }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);
  const altText = item?.name ? `${item.name} pencil artwork` : "Pencil artwork by Smartist";

  return (
    <div className="rounded-xl bg-white shadow-sm overflow-hidden transition-all duration-300 cursor-pointer hover:shadow-xl hover:-translate-y-1">
      <div className="w-full h-60 relative group rounded-lg overflow-hidden">
        <Image
          onClick={open}
          src={item?.images[0]}
          alt={altText}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="rounded-lg object-cover transition-transform duration-500 group-hover:scale-110"
        />
        {/* Subtle overlay on hover */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors duration-300 pointer-events-none rounded-lg" />
      </div>

      <Transition appear show={isOpen}>
        <Dialog
          as="div"
          className="relative z-50 focus:outline-none"
          onClose={close}
        >
          <div className="fixed inset-0 z-50 w-screen overflow-y-auto">
            <div className="flex min-h-full backdrop-blur-md items-center justify-center p-4 z-50">
              <TransitionChild
                enter="ease-in duration-300"
                enterFrom="opacity-0 transform-[scale(90%)]"
                enterTo="opacity-100 transform-[scale(100%)] "
                leave="ease-in duration-300 -translate-y-20"
                leaveFrom="opacity-100 transform-[scale(100%)] -translate-y-10"
                leaveTo="opacity-0 transform-[scale(50%)] -translate-y-10"
              >
                <DialogPanel className="w-full max-w-lg rounded-xl bg-black/10  z-50 p-6">
                  <div className="relative w-full h-[65vh] max-h-[600px]">
                    <Image
                      src={item?.images[0]}
                      alt={altText}
                      fill
                      sizes="(max-width: 640px) 95vw, 512px"
                      className="object-cover rounded-lg"
                    />
                  </div>
                  {item?.social_post_url && (
                    <div className="mt-4">
                      <SocialEmbed url={item.social_post_url} />
                    </div>
                  )}
                </DialogPanel>
              </TransitionChild>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
};

export default ProductCard;
