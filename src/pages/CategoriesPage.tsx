import React, { useMemo, useState } from "react";
import {
  Alert,
  AlertIcon,
  Badge,
  Box,
  Button,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  useColorModeValue,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { IoAdd, IoPencilOutline, IoTrashOutline } from "react-icons/io5";
import { useMutation, useQuery } from "react-query";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import SegmentedPicker from "../components/SegmentedPicker";
import IosBottomSheet from "../components/ios/IosBottomSheet";
import { TorrClient } from "../utils/TorrClient";
import { TorrCategory } from "../types";
import { useTransferState } from "../components/TransferStateProvider";

export interface CategoriesPageProps {
  embedded?: boolean;
}

const CategoriesPage = ({ embedded = false }: CategoriesPageProps) => {
  const [tab, setTab] = useState(0); // 0 = Categories, 1 = Tags
  const navigate = useNavigate();
  const toast = useToast();
  const { torrents, refetchSync } = useTransferState();

  const surfaceBg = useColorModeValue("#FFFFFF", "#1C1C1E");
  const borderColor = useColorModeValue(
    "rgba(60, 60, 67, 0.14)",
    "rgba(255, 255, 255, 0.12)"
  );
  const mutedColor = useColorModeValue("#5B616E", "#A1A7B3");

  // Categories
  const {
    data: categoriesData,
    isLoading: catsLoading,
    isError: catsError,
    refetch: refetchCats,
  } = useQuery("getCategoriesPage", TorrClient.getCategories);

  const { data: settings } = useQuery("settings-cats", TorrClient.getSettings);

  const editDisclosure = useDisclosure();
  const [selectedCategory, setSelectedCategory] = useState<{
    mode: "Add" | "Edit";
    cat: TorrCategory;
  }>({ mode: "Add", cat: { name: "", savePath: "" } });

  const { mutate: saveCategory, isLoading: saveCategoryLoading } = useMutation(
    "addEditCategory",
    async () => {
      if (selectedCategory.mode === "Add") {
        await TorrClient.addCategory(
          selectedCategory.cat.name.trim(),
          selectedCategory.cat.savePath.trim()
        );
      } else {
        await TorrClient.saveCategory(
          selectedCategory.cat.name,
          selectedCategory.cat.savePath.trim()
        );
      }
    },
    {
      onSuccess: async () => {
        toast({
          title:
            selectedCategory.mode === "Add"
              ? "Category created"
              : "Category updated",
          status: "success",
          duration: 1800,
        });
        await refetchCats();
        refetchSync();
        editDisclosure.onClose();
      },
      onError: (err: any) => {
        toast({
          title: "Category save failed",
          description: err?.message,
          status: "error",
        });
      },
    }
  );

  const { mutate: removeCategory, isLoading: removeCategoryLoading } =
    useMutation("removeCategory", TorrClient.removeCategories, {
      onSuccess: async () => {
        toast({ title: "Category removed", status: "success", duration: 1800 });
        await refetchCats();
        refetchSync();
        editDisclosure.onClose();
      },
      onError: (err: any) => {
        toast({ title: "Delete failed", description: err?.message, status: "error" });
      },
    });

  // Tags
  const {
    data: tagsData,
    isLoading: tagsLoading,
    isError: tagsError,
    refetch: refetchTags,
  } = useQuery("getTagsPage", TorrClient.getTags);

  const [newTagInput, setNewTagInput] = useState("");
  const { mutate: createTags, isLoading: creatingTags } = useMutation(
    "createTags",
    () => TorrClient.createTags(newTagInput.trim()),
    {
      onSuccess: async () => {
        setNewTagInput("");
        toast({ title: "Tag created", status: "success", duration: 1800 });
        await refetchTags();
        refetchSync();
      },
      onError: (err: any) => {
        toast({ title: "Could not create tag", description: err?.message, status: "error" });
      },
    }
  );

  const { mutate: deleteTag } = useMutation(
    "deleteTag",
    (tag: string) => TorrClient.deleteTags(tag),
    {
      onSuccess: async () => {
        toast({ title: "Tag deleted", status: "success", duration: 1800 });
        await refetchTags();
        refetchSync();
      },
      onError: (err: any) => {
        toast({ title: "Could not delete tag", description: err?.message, status: "error" });
      },
    }
  );

  const counts = useMemo(() => {
    const byCat: { [name: string]: number } = {};
    const byTag: { [name: string]: number } = {};
    Object.values(torrents).forEach((t) => {
      if (t.category) byCat[t.category] = (byCat[t.category] || 0) + 1;
      (t.tags || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .forEach((tag) => {
          byTag[tag] = (byTag[tag] || 0) + 1;
        });
    });
    return { byCat, byTag };
  }, [torrents]);

  const catList = Object.values(categoriesData || {}).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const tagList = (tagsData || []).slice().sort((a, b) => a.localeCompare(b));

  return (
    <Box>
      {!embedded && (
        <PageHeader
          title="Categories & Tags"
          subtitle="Organize torrents and map save locations"
          buttonLabel={tab === 0 ? "Add Category" : undefined}
          onAddButtonClick={
            tab === 0
              ? () => {
                  setSelectedCategory({ mode: "Add", cat: { name: "", savePath: "" } });
                  editDisclosure.onOpen();
                }
              : undefined
          }
        />
      )}
      {embedded && tab === 0 && (
        <Flex justifyContent="flex-end" mb={3}>
          <Button
            size="sm"
            colorScheme="blue"
            leftIcon={<IoAdd />}
            onClick={() => {
              setSelectedCategory({ mode: "Add", cat: { name: "", savePath: "" } });
              editDisclosure.onOpen();
            }}
          >
            Add Category
          </Button>
        </Flex>
      )}

      <Box maxW="360px" mb={5}>
        <SegmentedPicker
          ariaLabel="Labels view"
          options={["Categories", "Tags"]}
          selected={tab}
          onSelect={setTab}
        />
      </Box>

      {tab === 0 && (
        <Box key="cats-panel" className="iqbit-tab-enter">
          {catsLoading && (
            <Flex py={10} justifyContent="center" gap={2}>
              <Spinner size="sm" color="blue.500" />
              <Text fontSize="sm" color={mutedColor}>Loading categories...</Text>
            </Flex>
          )}
          {catsError && (
            <Alert status="error" borderRadius="14px" mb={4}>
              <AlertIcon />
              <Text fontSize="sm" flex={1}>Failed to load categories.</Text>
              <Button size="sm" onClick={() => refetchCats()}>Retry</Button>
            </Alert>
          )}
          {!catsLoading && !catsError && catList.length === 0 && (
            <Box
              bg={surfaceBg}
              border="1px solid"
              borderColor={borderColor}
              borderRadius="16px"
              p={8}
              textAlign="center"
            >
              <Heading size="sm" mb={1}>No categories yet</Heading>
              <Text fontSize="sm" color={mutedColor} mb={4}>
                Create a category to automatically sort downloads into dedicated folders.
              </Text>
              <Button
                colorScheme="blue"
                leftIcon={<IoAdd />}
                onClick={() => {
                  setSelectedCategory({ mode: "Add", cat: { name: "", savePath: "" } });
                  editDisclosure.onOpen();
                }}
              >
                Create Category
              </Button>
            </Box>
          )}
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} spacing={3}>
            {catList.map((cat) => (
              <Box
                key={cat.name}
                bg={surfaceBg}
                border="1px solid"
                borderColor={borderColor}
                borderRadius="16px"
                p={4}
              >
                <Flex justifyContent="space-between" alignItems="flex-start" gap={2}>
                  <Box minW={0} flex={1}>
                    <Flex alignItems="center" gap={2} mb={1}>
                      <Heading
                        as="button"
                        type="button"
                        size="sm"
                        textAlign="left"
                        _hover={{ color: "blue.500" }}
                        onClick={() =>
                          navigate("/", { state: { filterCategory: cat.name } })
                        }
                      >
                        {cat.name}
                      </Heading>
                      <Badge borderRadius="full" className="tabular-nums">
                        {counts.byCat[cat.name] || 0}
                      </Badge>
                    </Flex>
                    <Text fontSize="xs" color={mutedColor} wordBreak="break-all">
                      {cat.savePath || settings?.save_path || "Default save path"}
                    </Text>
                  </Box>
                  <IconButton
                    aria-label={`Edit category ${cat.name}`}
                    icon={<IoPencilOutline size={17} />}
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSelectedCategory({ mode: "Edit", cat });
                      editDisclosure.onOpen();
                    }}
                  />
                </Flex>
              </Box>
            ))}
          </SimpleGrid>
        </Box>
      )}

      {tab === 1 && (
        <VStack key="tags-panel" spacing={4} align="stretch" className="iqbit-tab-enter">
          <Box
            bg={surfaceBg}
            border="1px solid"
            borderColor={borderColor}
            borderRadius="16px"
            p={4}
          >
            <FormControl>
              <FormLabel fontSize="sm">Create Tags (comma-separated)</FormLabel>
              <Flex gap={2}>
                <Input
                  placeholder="movies, 4k, archive"
                  value={newTagInput}
                  onChange={(e) => setNewTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newTagInput.trim()) {
                      createTags();
                    }
                  }}
                />
                <Button
                  colorScheme="blue"
                  leftIcon={<IoAdd />}
                  isLoading={creatingTags}
                  isDisabled={!newTagInput.trim()}
                  onClick={() => createTags()}
                >
                  Add
                </Button>
              </Flex>
            </FormControl>
          </Box>

          {tagsLoading && (
            <Flex py={8} justifyContent="center" gap={2}>
              <Spinner size="sm" color="blue.500" />
              <Text fontSize="sm" color={mutedColor}>Loading tags...</Text>
            </Flex>
          )}
          {tagsError && (
            <Alert status="error" borderRadius="14px">
              <AlertIcon />
              <Text fontSize="sm" flex={1}>Failed to load tags.</Text>
              <Button size="sm" onClick={() => refetchTags()}>Retry</Button>
            </Alert>
          )}
          {!tagsLoading && !tagsError && tagList.length === 0 && (
            <Box
              bg={surfaceBg}
              border="1px solid"
              borderColor={borderColor}
              borderRadius="16px"
              p={8}
              textAlign="center"
            >
              <Heading size="sm" mb={1}>No tags created</Heading>
              <Text fontSize="sm" color={mutedColor}>
                Add a tag above to label and filter torrents across multiple categories.
              </Text>
            </Box>
          )}
          <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} spacing={3}>
            {tagList.map((tag) => (
              <Flex
                key={tag}
                bg={surfaceBg}
                border="1px solid"
                borderColor={borderColor}
                borderRadius="14px"
                p={3.5}
                alignItems="center"
                justifyContent="space-between"
                gap={2}
              >
                <Flex alignItems="center" gap={2} minW={0}>
                  <Button
                    variant="unstyled"
                    fontWeight={600}
                    fontSize="sm"
                    h="auto"
                    _hover={{ color: "blue.500" }}
                    onClick={() => navigate("/", { state: { filterTag: tag } })}
                  >
                    {tag}
                  </Button>
                  <Badge borderRadius="full" className="tabular-nums">
                    {counts.byTag[tag] || 0}
                  </Badge>
                </Flex>
                <IconButton
                  aria-label={`Delete tag ${tag}`}
                  icon={<IoTrashOutline size={16} />}
                  size="sm"
                  variant="ghost"
                  colorScheme="red"
                  onClick={() => deleteTag(tag)}
                />
              </Flex>
            ))}
          </SimpleGrid>
        </VStack>
      )}

      <IosBottomSheet
        title={`${selectedCategory.mode} Category`}
        disclosure={editDisclosure}
      >
        <VStack spacing={4} align="stretch">
          <FormControl isRequired>
            <FormLabel fontSize="sm">Category Name</FormLabel>
            {selectedCategory.mode === "Edit" ? (
              <Heading size="md">{selectedCategory.cat.name}</Heading>
            ) : (
              <Input
                value={selectedCategory.cat.name}
                onChange={(e) =>
                  setSelectedCategory((curr) => ({
                    ...curr,
                    cat: { ...curr.cat, name: e.target.value },
                  }))
                }
              />
            )}
          </FormControl>
          <FormControl>
            <FormLabel fontSize="sm">Save Path</FormLabel>
            <Input
              placeholder={settings?.save_path || "/downloads/category"}
              value={selectedCategory.cat.savePath}
              onChange={(e) =>
                setSelectedCategory((curr) => ({
                  ...curr,
                  cat: { ...curr.cat, savePath: e.target.value },
                }))
              }
            />
            {settings?.save_path && (
              <FormHelperText fontSize="xs">
                Default path: {settings.save_path}
              </FormHelperText>
            )}
          </FormControl>
          <Flex gap={3} mt={2}>
            {selectedCategory.mode === "Edit" && (
              <IconButton
                aria-label="Delete category"
                icon={<IoTrashOutline size={20} />}
                colorScheme="red"
                variant="outline"
                size="lg"
                isLoading={removeCategoryLoading}
                onClick={() => removeCategory(selectedCategory.cat.name)}
              />
            )}
            <Button
              flex={1}
              size="lg"
              colorScheme="blue"
              isLoading={saveCategoryLoading}
              isDisabled={!selectedCategory.cat.name.trim()}
              onClick={() => saveCategory()}
            >
              {selectedCategory.mode === "Add" ? "Create Category" : "Save Changes"}
            </Button>
          </Flex>
        </VStack>
      </IosBottomSheet>
    </Box>
  );
};

export default CategoriesPage;
